-- Rhythm Ruins (level 4) plays at 80 BPM, so one beat is 750 ms and an
-- off-beat ("and") is 375 ms after it. The pattern seeded in
-- 20261208000000_mvp_gameplay.sql placed taps at 1000 and 2000 ms, which are
-- off the 80 BPM grid and cannot line up with the metronome. Keep the same
-- idea (a beat and its "and", three times) on the 80 BPM grid: beats 1, 3
-- and 5, each followed by its off-beat.
update public.rhythm_challenges as rc
set beat_pattern = array[0, 375, 1500, 1875, 3000, 3375]::integer[]
from public.challenges as c
where rc.challenge_id = c.challenge_id
  and c.level_number = 4
  and c.type = 'RHYTHM';
