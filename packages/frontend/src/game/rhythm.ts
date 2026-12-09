// Rhythm grading (US-02). A round is: a four-beat count-in, then the student
// taps the quest's beat pattern while the metronome keeps time. Tap times and
// pattern offsets are in ms from the first beat after the count-in.

export const COUNT_IN_BEATS = 4;
/** Points lost for each tap beyond the pattern, so mashing doesn't pay. */
export const EXTRA_TAP_PENALTY = 10;

export function beatMs(tempoBpm: number) {
  return 60_000 / tempoBpm;
}

/** Score for one tap: 100 when exact, 70 at the edge of the timing window. */
export function tapScore(errorMs: number, windowMs: number) {
  return Math.max(0, 100 - (Math.abs(errorMs) / windowMs) * 30);
}

export interface RhythmGrade {
  accuracy: number;
  /** Per pattern beat: ms early (-) or late (+), or null if missed. */
  errors: (number | null)[];
}

/**
 * Match each pattern beat to the closest unused tap and average the scores.
 * Taps during the count-in (before the first beat's window) are ignored, a
 * beat with no tap within three windows scores 0, and extra taps cost points.
 */
export function gradeTaps(
  pattern: number[],
  taps: number[],
  windowMs: number
): RhythmGrade {
  if (!pattern.length) return { accuracy: 0, errors: [] };
  const considered = taps
    .filter((tap) => tap >= pattern[0] - windowMs)
    .sort((left, right) => left - right);
  const used = new Set<number>();
  const errors = pattern.map((beat) => {
    let best = -1;
    for (let index = 0; index < considered.length; index += 1) {
      if (used.has(index)) continue;
      if (
        best === -1 ||
        Math.abs(considered[index] - beat) < Math.abs(considered[best] - beat)
      ) {
        best = index;
      }
    }
    if (best === -1 || Math.abs(considered[best] - beat) > windowMs * 3) {
      return null;
    }
    used.add(best);
    return considered[best] - beat;
  });

  const total = errors.reduce<number>(
    (sum, error) => sum + (error === null ? 0 : tapScore(error, windowMs)),
    0
  );
  const extras = Math.max(0, considered.length - pattern.length);
  const accuracy = Math.max(
    0,
    total / pattern.length - extras * EXTRA_TAP_PENALTY
  );
  return { accuracy, errors };
}

/** Metronome beats (ms) from the first beat through the end of the pattern. */
export function metronomeBeats(pattern: number[], tempoBpm: number) {
  const beat = beatMs(tempoBpm);
  const last = pattern.length ? pattern[pattern.length - 1] : 0;
  const beats: number[] = [];
  for (let time = 0; time <= last + 1; time += beat) beats.push(time);
  return beats;
}
