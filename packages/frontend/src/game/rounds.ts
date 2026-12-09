import type { PitchConfig, RhythmConfig } from "./types";

// Per-round variety (US-02). Each round's notes or tempo are drawn from the
// quest's pool with a random generator seeded by the battle id and round
// number: every battle is different, but a round stays the same after a
// refresh or a pause, and no extra data is stored.

/** Small seeded random generator (mulberry32): returns 0 <= x < 1. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function singleNoteIndex(poolSize: number, battleId: number, round: number) {
  return Math.floor(
    seededRandom(battleId * 1009 + round * 7919 + 1)() * poolSize
  );
}

/**
 * The notes to sing in one round. With sequence_length 1 it is one note from
 * the pool, never the same as the round before. Longer sequences are a
 * stepwise run of neighbouring pool notes, going up or down.
 */
export function pitchRoundNotes(
  config: PitchConfig,
  battleId: number,
  round: number
): string[] {
  const pool = config.target_notes;
  if (!pool.length) return [];
  const length = Math.max(
    1,
    Math.min(config.sequence_length ?? 1, pool.length)
  );

  if (length === 1) {
    // Walk the rounds in order so each one can avoid the note before it.
    let previous = -1;
    let index = 0;
    for (let step = 0; step <= round; step += 1) {
      index = singleNoteIndex(pool.length, battleId, step);
      if (pool.length > 1 && index === previous) {
        index = (index + 1) % pool.length;
      }
      previous = index;
    }
    return [pool[index]];
  }

  const random = seededRandom(battleId * 2003 + round * 104729 + 7);
  const start = Math.floor(random() * (pool.length - length + 1));
  const run = pool.slice(start, start + length);
  return random() < 0.5 ? run : run.reverse();
}

/** All tempos a rhythm quest uses, in BPM. */
export function tempoOptions(config: RhythmConfig): number[] {
  return config.tempo_options?.length
    ? config.tempo_options
    : [config.tempo_bpm];
}

/**
 * The tempo for one round. Rounds go through every tempo option in a
 * shuffled order, then reshuffle, so each tempo comes up evenly.
 */
export function rhythmRoundTempo(
  config: RhythmConfig,
  battleId: number,
  round: number
): number {
  const options = tempoOptions(config);
  const cycle = Math.floor(round / options.length);
  const order = shuffled(
    options,
    seededRandom(battleId * 31 + cycle * 977 + 3)
  );
  return order[round % options.length];
}

/** All beat patterns a rhythm quest uses (ms at tempo_bpm). */
export function patternOptions(config: RhythmConfig): number[][] {
  const options = (config.pattern_options ?? []).filter(
    (pattern) => Array.isArray(pattern) && pattern.length > 0
  );
  return options.length ? options : [config.beat_pattern];
}

/**
 * The beat pattern for one round (ms at tempo_bpm). Like the tempo, rounds
 * go through every pattern in a shuffled order before any repeats.
 */
export function rhythmRoundPattern(
  config: RhythmConfig,
  battleId: number,
  round: number
): number[] {
  const options = patternOptions(config);
  const cycle = Math.floor(round / options.length);
  const order = shuffled(
    options,
    seededRandom(battleId * 61 + cycle * 1601 + 11)
  );
  return order[round % options.length];
}

/** A beat pattern (ms at tempo_bpm, beat_pattern by default) at another tempo. */
export function patternAtTempo(
  config: RhythmConfig,
  tempoBpm: number,
  pattern: number[] = config.beat_pattern
): number[] {
  return pattern.map((time) =>
    Math.round((time * config.tempo_bpm) / tempoBpm)
  );
}
