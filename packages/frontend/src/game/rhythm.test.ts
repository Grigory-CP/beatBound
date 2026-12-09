import { describe, expect, it } from "vitest";
import { beatMs, gradeTaps, metronomeBeats, tapScore } from "./rhythm";

const STEADY = [0, 1000, 2000, 3000];

describe("tapScore", () => {
  it("is 100 on the beat and 70 at the edge of the window", () => {
    expect(tapScore(0, 200)).toBe(100);
    expect(tapScore(-200, 200)).toBe(70);
    expect(tapScore(1000, 200)).toBe(0);
  });
});

describe("gradeTaps", () => {
  it("gives 100% for taps exactly on the pattern", () => {
    expect(gradeTaps(STEADY, STEADY, 200)).toEqual({
      accuracy: 100,
      errors: [0, 0, 0, 0]
    });
  });

  it("records early and late taps", () => {
    const grade = gradeTaps(STEADY, [-100, 1100, 2000, 3000], 200);
    expect(grade.errors).toEqual([-100, 100, 0, 0]);
    expect(grade.accuracy).toBeCloseTo(92.5);
  });

  it("scores a missed beat as 0", () => {
    const grade = gradeTaps(STEADY, [0, 1000, 2000], 200);
    expect(grade.errors).toEqual([0, 0, 0, null]);
    expect(grade.accuracy).toBe(75);
  });

  it("ignores taps along with the count-in", () => {
    const grade = gradeTaps(STEADY, [-3000, -2000, -1000, ...STEADY], 200);
    expect(grade.accuracy).toBe(100);
  });

  it("makes mashing the button cost points", () => {
    const mash = Array.from({ length: 31 }, (_, index) => index * 100);
    expect(gradeTaps(STEADY, mash, 200).accuracy).toBe(0);
    expect(gradeTaps(STEADY, [...STEADY, 1500], 200).accuracy).toBe(90);
  });

  it("does not count a tap far from any beat as a hit", () => {
    expect(gradeTaps([0], [900], 200).errors).toEqual([null]);
  });
});

describe("metronome", () => {
  it("converts BPM to a beat length", () => {
    expect(beatMs(60)).toBe(1000);
    expect(beatMs(80)).toBe(750);
  });

  it("clicks every beat through the end of the pattern", () => {
    expect(metronomeBeats([0, 375, 1500, 1875, 3000, 3375], 80)).toEqual([
      0, 750, 1500, 2250, 3000
    ]);
  });
});
