-- Accuracy-based battle damage (replaces the fixed-round result).
-- Each round damages the monster by that round's accuracy; a 70% average
-- over all of a quest's rounds defeats it exactly on the last round, and a
-- higher average defeats it earlier. The player's health measures how much
-- accuracy can still be lost before a 70% average becomes impossible, so a
-- battle also ends early once it can no longer be won. Win and loss still
-- match the 70% pass rule used by record_level_attempt. CREATE OR REPLACE
-- keeps the existing grants (service_role only).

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
  v_player_max_health integer;
  v_acc_sum numeric;
  v_target numeric;
  v_allowance numeric;
  v_old_enemy integer;
  v_old_player integer;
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

  select ch.max_health
  into v_player_max_health
  from public.characters as ch
  where ch.character_id = v_battle.character_id;

  v_old_turns := coalesce((v_battle.saved_state ->> 'turns')::integer, 0);
  v_turns := v_old_turns + 1;
  -- Exact running total of accuracy (the stored average is rounded).
  v_acc_sum := coalesce(
    (v_battle.saved_state ->> 'acc_sum')::numeric,
    v_battle.accuracy * v_old_turns
  ) + p_accuracy;
  v_battle.score := v_battle.score + p_score;
  v_battle.accuracy := round(v_acc_sum / v_turns, 2);

  -- Damage follows accuracy. The monster's health is the accuracy still
  -- needed for a 70% average over every round: 70% each round empties it on
  -- the last round, better rounds empty it sooner. The player's health is the
  -- room left for mistakes: it empties only once a 70% average can no longer
  -- be reached. Exactly one of the two empties by the last round.
  v_target := 70 * v_round_limit;
  v_allowance := 30 * v_round_limit;
  v_old_enemy := v_battle.enemy_health;
  v_old_player := v_battle.player_health;

  if v_acc_sum >= v_target then
    v_battle.enemy_health := 0;
    v_outcome := 'WON';
  elsif (100 * v_turns - v_acc_sum) > v_allowance then
    v_battle.player_health := 0;
    v_outcome := 'LOST';
  else
    v_battle.enemy_health := greatest(
      1,
      ceil(v_enemy_max_health * (1 - v_acc_sum / v_target))::integer
    );
    v_battle.player_health := greatest(
      1,
      ceil(
        v_player_max_health * (1 - (100 * v_turns - v_acc_sum) / v_allowance)
      )::integer
    );
  end if;

  v_player_damage := greatest(0, v_old_enemy - v_battle.enemy_health);
  v_enemy_damage := greatest(0, v_old_player - v_battle.player_health);

  v_battle.saved_state := coalesce(v_battle.saved_state, '{}'::jsonb)
    || jsonb_build_object('turns', v_turns, 'acc_sum', v_acc_sum);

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
