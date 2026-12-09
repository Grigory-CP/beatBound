-- More variety on every quest, at the same difficulty. Pitch quests get a
-- wider pool of notes (same note count per round, tolerance and hold time);
-- rhythm quests get several beat patterns of the same kind, picked per round
-- by the browser (game/rounds.ts) the same way as the tempo: seeded by the
-- battle id and round number, so nothing extra is stored.

-- Beat patterns a rhythm quest rotates through, each in ms at tempo_bpm like
-- beat_pattern. Null means beat_pattern only.
alter table public.rhythm_challenges
  add column if not exists pattern_options jsonb
    check (pattern_options is null or jsonb_typeof(pattern_options) = 'array');

-- Pitch: one note per round from five comfortable notes (World 1); two-note
-- runs from six chord and scale notes (World 3 boss); three-note scale runs
-- across nine notes (World 6 boss).
update public.pitch_challenges as pc
set target_notes = content.target_notes
from public.challenges as c
join (values
  (1, array['C4', 'D4', 'E4', 'F4', 'G4']::text[]),
  (3, array['C4', 'D4', 'E4', 'G4', 'A4', 'C5']::text[]),
  (6, array['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5']::text[])
) as content(level_number, target_notes)
  on content.level_number = c.level_number
where pc.challenge_id = c.challenge_id
  and c.type = 'PITCH';

-- Rhythm: World 2 steady quarter notes (60 BPM grid, one beat = 1000 ms);
-- World 4 beat-and pairs (80 BPM grid, beat 750 ms, "and" 375 ms);
-- World 5 eighth notes (100 BPM grid, eighth = 300 ms).
update public.rhythm_challenges as rc
set pattern_options = content.pattern_options
from public.challenges as c
join (values
  (2, '[[0, 1000, 2000, 3000],
        [0, 1000, 2000, 3000, 4000, 5000],
        [0, 1000, 3000, 4000],
        [0, 1000, 2000, 4000]]'::jsonb),
  (4, '[[0, 375, 1500, 1875, 3000, 3375],
        [0, 375, 750, 1125, 2250, 2625],
        [0, 750, 1125, 1500, 2250, 2625],
        [0, 375, 1500, 2250, 2625, 3000]]'::jsonb),
  (5, '[[0, 300, 600, 900, 1200, 1500],
        [0, 300, 600, 1200, 1500, 1800],
        [0, 600, 900, 1200, 1500, 2100],
        [0, 300, 900, 1200, 1500, 1800]]'::jsonb)
) as content(level_number, pattern_options)
  on content.level_number = c.level_number
where rc.challenge_id = c.challenge_id
  and c.type = 'RHYTHM';

update public.challenges
set description = content.description
from (values
  (1, 'Match one note per round: C4, D4, E4, F4 or G4.'),
  (2, 'Keep steady beats, with a rest now and then, at 60, 70 or 80 BPM.'),
  (3, 'Boss: sing two-note runs from C4 up to C5.'),
  (4, 'Tap beat-and pairs in new orders at 70, 80 or 90 BPM.'),
  (5, 'Tap fast eighth notes and short rests at 90, 100 or 110 BPM.'),
  (6, 'Final boss: sing three-note scale runs from C4 up to D5.')
) as content(level_number, description)
where public.challenges.level_number = content.level_number;
