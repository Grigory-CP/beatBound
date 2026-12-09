begin;

-- The quest map and battle engine read the same round and boss metadata.
alter table public.challenges
  add column if not exists description text,
  add column if not exists round_count integer not null default 6
    check (round_count between 1 and 20),
  add column if not exists is_boss boolean not null default false;

insert into public.challenges (
  type,
  title,
  description,
  level_number,
  difficulty,
  unlock_level,
  xp_reward,
  round_count,
  is_boss
)
values
  ('PITCH', 'Warm-Up Meadow', 'Match a comfortable starting note.', 1, 1, 1, 100, 6, false),
  ('RHYTHM', 'Note Forest', 'Keep four steady beats.', 2, 1, 2, 100, 6, false),
  ('PITCH', 'Echo Cavern', 'Echo a three-note chord.', 3, 2, 3, 100, 10, true),
  ('RHYTHM', 'Rhythm Ruins', 'Hold an off-beat groove.', 4, 3, 4, 100, 6, false),
  ('RHYTHM', 'Tempo Tower', 'Climb with a faster pulse.', 5, 4, 5, 100, 6, false),
  ('PITCH', 'Moonlight Stage', 'Perform a complete octave.', 6, 5, 6, 100, 10, true)
on conflict (level_number) do update
set type = excluded.type,
    title = excluded.title,
    description = excluded.description,
    difficulty = excluded.difficulty,
    unlock_level = excluded.unlock_level,
    xp_reward = excluded.xp_reward,
    round_count = excluded.round_count,
    is_boss = excluded.is_boss;

-- Remove a stale subtype row if a development database used another type.
delete from public.pitch_challenges as pc
using public.challenges as c
where pc.challenge_id = c.challenge_id and c.type <> 'PITCH';

delete from public.rhythm_challenges as rc
using public.challenges as c
where rc.challenge_id = c.challenge_id and c.type <> 'RHYTHM';

insert into public.pitch_challenges (
  challenge_id,
  target_notes,
  tolerance_cents,
  hold_time_ms
)
select c.challenge_id, content.target_notes, content.tolerance_cents, content.hold_time_ms
from public.challenges as c
join (values
  (1, array['C4']::text[], 50, 800),
  (3, array['C4', 'E4', 'G4']::text[], 40, 600),
  (6, array['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']::text[], 35, 600)
) as content(level_number, target_notes, tolerance_cents, hold_time_ms)
  on content.level_number = c.level_number
on conflict (challenge_id) do update
set target_notes = excluded.target_notes,
    tolerance_cents = excluded.tolerance_cents,
    hold_time_ms = excluded.hold_time_ms;

insert into public.rhythm_challenges (
  challenge_id,
  beat_pattern,
  tempo_bpm,
  timing_window_ms
)
select c.challenge_id, content.beat_pattern, content.tempo_bpm, content.timing_window_ms
from public.challenges as c
join (values
  (2, array[0, 1000, 2000, 3000]::integer[], 60, 200),
  (4, array[0, 375, 1000, 1375, 2000, 2375]::integer[], 80, 150),
  (5, array[0, 300, 600, 900, 1200, 1500]::integer[], 100, 130)
) as content(level_number, beat_pattern, tempo_bpm, timing_window_ms)
  on content.level_number = c.level_number
on conflict (challenge_id) do update
set beat_pattern = excluded.beat_pattern,
    tempo_bpm = excluded.tempo_bpm,
    timing_window_ms = excluded.timing_window_ms;

-- Include the configured round limit in every battle response.
create or replace function public.battle_json(p_battle_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  select jsonb_build_object(
    'battle_id', b.battle_id,
    'status', b.status,
    'outcome', case
      when b.status = 'COMPLETED' and b.enemy_health = 0 then 'WON'
      when b.status = 'COMPLETED' and b.player_health = 0 then 'LOST'
      else null
    end,
    'level_number', c.level_number,
    'challenge_type', c.type,
    'round_limit', c.round_count,
    'enemy', jsonb_build_object(
      'enemy_id', e.enemy_id,
      'name', e.name,
      'max_health', e.max_health,
      'attack_power', e.attack_power,
      'sprite_url', e.sprite_url
    ),
    'player_health', b.player_health,
    'player_max_health', ch.max_health,
    'enemy_health', b.enemy_health,
    'score', b.score,
    'accuracy', b.accuracy,
    'turns', coalesce((b.saved_state ->> 'turns')::integer, 0),
    'started_at', b.started_at,
    'ended_at', b.ended_at
  )
  into v_result
  from public.battles as b
  join public.challenges as c on c.challenge_id = b.challenge_id
  join public.enemies as e on e.enemy_id = b.enemy_id
  join public.characters as ch on ch.character_id = b.character_id
  where b.battle_id = p_battle_id;

  return v_result;
end;
$$;

-- Battles resolve on their configured final round. Accuracy controls both the
-- health animation during the level and the final pass/fail result.
create or replace function public.submit_battle_turn(
  p_student_id uuid,
  p_battle_id bigint,
  p_score int,
  p_accuracy numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_battle public.battles%rowtype;
  v_classroom_id bigint;
  v_level_number integer;
  v_round_limit integer;
  v_enemy_max_health integer;
  v_attack_power integer;
  v_old_turns integer;
  v_turns integer;
  v_player_damage integer := 0;
  v_enemy_damage integer := 0;
  v_outcome text := 'ONGOING';
  v_level_result jsonb := null;
begin
  if p_score is null or p_score < 0
    or p_accuracy is null or p_accuracy < 0 or p_accuracy > 100 then
    raise exception 'invalid_turn';
  end if;

  select b.*
  into v_battle
  from public.battles as b
  join public.characters as ch on ch.character_id = b.character_id
  where b.battle_id = p_battle_id
    and ch.student_id = p_student_id
  for update of b;
  if not found then
    raise exception 'battle_not_found';
  end if;

  if v_battle.status <> 'ACTIVE' then
    raise exception 'battle_not_active';
  end if;

  select e.attack_power, e.max_health
  into v_attack_power, v_enemy_max_health
  from public.enemies as e
  where e.enemy_id = v_battle.enemy_id;

  select c.level_number, c.round_count
  into v_level_number, v_round_limit
  from public.challenges as c
  where c.challenge_id = v_battle.challenge_id;

  v_old_turns := coalesce((v_battle.saved_state ->> 'turns')::integer, 0);
  v_turns := v_old_turns + 1;
  v_battle.score := v_battle.score + p_score;
  v_battle.accuracy := round(
    (v_battle.accuracy * v_old_turns + p_accuracy) / v_turns,
    2
  );

  if v_turns >= v_round_limit then
    if v_battle.accuracy >= 70 then
      v_player_damage := v_battle.enemy_health;
      v_battle.enemy_health := 0;
      v_outcome := 'WON';
    else
      v_enemy_damage := v_battle.player_health;
      v_battle.player_health := 0;
      v_outcome := 'LOST';
    end if;
  else
    v_player_damage := greatest(
      0,
      least(
        v_battle.enemy_health - 1,
        floor((v_enemy_max_health::numeric / v_round_limit) * p_accuracy / 100)::integer
      )
    );
    v_battle.enemy_health := greatest(1, v_battle.enemy_health - v_player_damage);
    v_enemy_damage := case
      when p_accuracy >= 70 then ceil(v_attack_power / 2.0)::integer
      else v_attack_power
    end;
    v_battle.player_health := greatest(1, v_battle.player_health - v_enemy_damage);
  end if;

  v_battle.saved_state := coalesce(v_battle.saved_state, '{}'::jsonb)
    || jsonb_build_object('turns', v_turns);

  update public.battles as b
  set enemy_health = v_battle.enemy_health,
      player_health = v_battle.player_health,
      score = v_battle.score,
      accuracy = v_battle.accuracy,
      saved_state = v_battle.saved_state,
      status = case when v_outcome = 'ONGOING' then b.status else 'COMPLETED' end,
      ended_at = case when v_outcome = 'ONGOING' then b.ended_at else now() end
  where b.battle_id = p_battle_id;

  if v_outcome = 'WON' then
    update public.student_reports as sr
    set battles_played = sr.battles_played + 1,
        battles_won = sr.battles_won + 1
    where sr.student_id = p_student_id;

    select s.classroom_id
    into v_classroom_id
    from public.students as s
    where s.user_id = p_student_id;

    update public.classroom_reports as cr
    set total_battles_won = cr.total_battles_won + 1
    where cr.classroom_id = v_classroom_id;

    v_level_result := public.record_level_attempt(
      p_student_id,
      v_level_number,
      v_battle.score,
      v_battle.accuracy
    );
  elsif v_outcome = 'LOST' then
    update public.student_reports as sr
    set battles_played = sr.battles_played + 1
    where sr.student_id = p_student_id;

    -- Failed battles count as attempts so struggling reports reflect reality.
    v_level_result := public.record_level_attempt(
      p_student_id,
      v_level_number,
      v_battle.score,
      v_battle.accuracy
    );
  end if;

  return jsonb_build_object(
    'battle', public.battle_json(p_battle_id),
    'turn', jsonb_build_object(
      'player_damage', v_player_damage,
      'enemy_damage', v_enemy_damage
    ),
    'outcome', v_outcome,
    'level_result', v_level_result
  );
end;
$$;

commit;
