-- Quest variety: rounds draw their notes and tempos from a pool instead of
-- repeating one fixed note or tempo. The browser picks each round's notes or
-- tempo with a generator seeded by the battle id and round number, so a
-- round is stable after a refresh and nothing extra is stored per battle.

-- How many notes a pitch round asks for: 1 = one held note, more = a
-- stepwise run of neighbouring notes from target_notes, sung back in order.
alter table public.pitch_challenges
  add column if not exists sequence_length integer not null default 1
    check (sequence_length between 1 and 8);

-- Tempos a rhythm quest rotates through. beat_pattern stays in ms at
-- tempo_bpm and is scaled to each tempo. Null means tempo_bpm only.
alter table public.rhythm_challenges
  add column if not exists tempo_options integer[]
    check (
      tempo_options is null
      or (
        cardinality(tempo_options) > 0
        and 30 <= all (tempo_options)
        and 300 >= all (tempo_options)
      )
    );

-- Pitch quests: level 1 single notes, then longer and higher sequences.
update public.pitch_challenges as pc
set target_notes = content.target_notes,
    tolerance_cents = content.tolerance_cents,
    hold_time_ms = content.hold_time_ms,
    sequence_length = content.sequence_length
from public.challenges as c
join (values
  (1, array['C4', 'D4', 'E4']::text[], 50, 800, 1),
  (3, array['C4', 'E4', 'G4', 'C5']::text[], 40, 500, 2),
  (6, array['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']::text[], 35, 500, 3)
) as content(level_number, target_notes, tolerance_cents, hold_time_ms, sequence_length)
  on content.level_number = c.level_number
where pc.challenge_id = c.challenge_id
  and c.type = 'PITCH';

-- Rhythm quests: each one rotates through three tempos.
update public.rhythm_challenges as rc
set tempo_options = content.tempo_options
from public.challenges as c
join (values
  (2, array[60, 70, 80]::integer[]),
  (4, array[70, 80, 90]::integer[]),
  (5, array[90, 100, 110]::integer[])
) as content(level_number, tempo_options)
  on content.level_number = c.level_number
where rc.challenge_id = c.challenge_id
  and c.type = 'RHYTHM';

-- Describe the new content on the quest map.
update public.challenges
set description = content.description
from (values
  (1, 'Match C4, D4 or E4, one note per round.'),
  (2, 'Keep four steady beats at 60, 70 or 80 BPM.'),
  (3, 'Boss: sing two-note runs from C4, E4, G4 and C5.'),
  (4, 'Tap beat-and pairs at 70, 80 or 90 BPM.'),
  (5, 'Tap fast eighth notes at 90, 100 or 110 BPM.'),
  (6, 'Final boss: sing three-note runs of the C major scale.')
) as content(level_number, description)
where public.challenges.level_number = content.level_number;
