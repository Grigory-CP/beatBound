import { describe, expect, it } from "vitest";
import { detectFundamentalFrequency } from "./microphone";

describe("detectFundamentalFrequency", () => {
  it("detects a 440 Hz sine wave", () => {
    const sampleRate = 44_100;
    const samples = Float32Array.from({ length: 2048 }, (_, index) =>
      Math.sin((2 * Math.PI * 440 * index) / sampleRate)
    );

    expect(detectFundamentalFrequency(samples, sampleRate)).toBeCloseTo(
      440,
      -1
    );
  });

  it("treats quiet input as silence", () => {
    expect(
      detectFundamentalFrequency(new Float32Array(2048), 44_100)
    ).toBeNull();
  });
});
