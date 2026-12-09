import { describe, expect, it } from "vitest";
import {
  patternAtTempo,
  pitchRoundNotes,
  rhythmRoundPattern,
  rhythmRoundTempo,
  seededRandom,
  shuffled
} from "./rounds";
import type { PitchConfig, RhythmConfig } from "./types";

const warmUp: PitchConfig = {
  target_notes: ["C4", "D4", "E4"],
  tolerance_cents: 50,
  hold_time_ms: 800,
  sequence_length: 1
};

const scale: PitchConfig = {
  target_notes: ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"],
  tolerance_cents: 35,
  hold_time_ms: 500,
  sequence_length: 3
};

const steady: RhythmConfig = {
  beat_pattern: [0, 1000, 2000, 3000],
  tempo_bpm: 60,
  timing_window_ms: 200,
  tempo_options: [60, 70, 80]
};

describe("seededRandom", () => {
  it("repeats for the same seed and stays in [0, 1)", () => {
    const first = seededRandom(42);
    const second = seededRandom(42);
    for (let index = 0; index < 50; index += 1) {
      const value = first();
      expect(value).toBe(second());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("shuffles without losing items", () => {
    expect(shuffled([1, 2, 3, 4], seededRandom(3)).sort()).toEqual([
      1, 2, 3, 4
    ]);
  });
});

describe("pitchRoundNotes", () => {
  it("gives the same note for the same battle and round (refresh-safe)", () => {
    expect(pitchRoundNotes(warmUp, 9, 2)).toEqual(
      pitchRoundNotes(warmUp, 9, 2)
    );
  });

  it("draws single notes from the pool and never repeats the last round", () => {
    const seen = new Set<string>();
    for (let round = 0; round < 30; round += 1) {
      const [note] = pitchRoundNotes(warmUp, 5, round);
      expect(warmUp.target_notes).toContain(note);
      if (round > 0)
        expect(note).not.toBe(pitchRoundNotes(warmUp, 5, round - 1)[0]);
      seen.add(note);
    }
    expect(seen.size).toBe(3);
  });

  it("varies between battles", () => {
    const battles = Array.from(
      { length: 10 },
      (_, id) => pitchRoundNotes(warmUp, id, 0)[0]
    );
    expect(new Set(battles).size).toBeGreaterThan(1);
  });

  it("builds stepwise runs of neighbouring notes for sequences", () => {
    for (let round = 0; round < 20; round += 1) {
      const notes = pitchRoundNotes(scale, 11, round);
      expect(notes).toHaveLength(3);
      const positions = notes.map((note) => scale.target_notes.indexOf(note));
      const step = positions[1] - positions[0];
      expect(Math.abs(step)).toBe(1);
      expect(positions[2] - positions[1]).toBe(step);
    }
  });

  it("treats a missing sequence_length as one note", () => {
    const legacy: PitchConfig = { ...warmUp, sequence_length: undefined };
    expect(pitchRoundNotes(legacy, 1, 0)).toHaveLength(1);
  });
});

describe("rhythm tempo variety", () => {
  it("uses every tempo once per cycle, in a shuffled order", () => {
    const firstCycle = [0, 1, 2].map((round) =>
      rhythmRoundTempo(steady, 4, round)
    );
    expect([...firstCycle].sort()).toEqual([60, 70, 80]);
    const secondCycle = [3, 4, 5].map((round) =>
      rhythmRoundTempo(steady, 4, round)
    );
    expect([...secondCycle].sort()).toEqual([60, 70, 80]);
  });

  it("falls back to tempo_bpm without options", () => {
    expect(rhythmRoundTempo({ ...steady, tempo_options: null }, 4, 3)).toBe(60);
  });

  it("scales the pattern to the round's tempo", () => {
    expect(patternAtTempo(steady, 80)).toEqual([0, 750, 1500, 2250]);
    expect(patternAtTempo(steady, 60)).toEqual(steady.beat_pattern);
  });
});

describe("rhythm pattern variety", () => {
  const config: RhythmConfig = {
    beat_pattern: [0, 1000, 2000, 3000],
    tempo_bpm: 60,
    timing_window_ms: 200,
    pattern_options: [
      [0, 1000, 2000, 3000],
      [0, 1000, 3000, 4000],
      [0, 1000, 2000, 4000]
    ]
  };

  it("uses every pattern once before repeating, and keeps a round stable", () => {
    const rounds = [0, 1, 2].map((round) =>
      rhythmRoundPattern(config, 42, round).join(",")
    );
    expect(new Set(rounds).size).toBe(3);
    expect(rhythmRoundPattern(config, 42, 1)).toEqual(
      rhythmRoundPattern(config, 42, 1)
    );
  });

  it("falls back to beat_pattern and scales a pattern to another tempo", () => {
    expect(
      rhythmRoundPattern({ ...config, pattern_options: null }, 1, 0)
    ).toEqual([0, 1000, 2000, 3000]);
    expect(patternAtTempo(config, 120, [0, 1000, 3000])).toEqual([
      0, 500, 1500
    ]);
  });
});
