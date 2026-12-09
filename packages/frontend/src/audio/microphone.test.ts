import { describe, expect, it } from "vitest";
import {
  FRAME_MS,
  noiseGate,
  readFrame,
  rootMeanSquare,
  summarizePitch,
  type FrameReading
} from "./microphone";

const SAMPLE_RATE = 44_100;

function sine(hz: number, amplitude = 0.5, length = 2048) {
  return Float32Array.from(
    { length },
    (_, index) => amplitude * Math.sin((2 * Math.PI * hz * index) / SAMPLE_RATE)
  );
}

function noise(amplitude: number, length = 2048) {
  let seed = 7;
  return Float32Array.from({ length }, () => {
    seed = (seed * 16807) % 2147483647;
    return amplitude * ((seed / 2147483647) * 2 - 1);
  });
}

const sung = (frequency: number, rms = 0.2): FrameReading => ({
  rms,
  frequency,
  clarity: 0.97
});
const quiet: FrameReading = { rms: 0.002, frequency: null, clarity: 0.1 };

describe("readFrame (Pitchy)", () => {
  it("detects a 261.6 Hz (C4) sine wave with high clarity", () => {
    const reading = readFrame(sine(261.63), SAMPLE_RATE);
    expect(reading.frequency).toBeCloseTo(261.63, 0);
    expect(reading.clarity).toBeGreaterThan(0.9);
    expect(reading.rms).toBeCloseTo(0.5 / Math.SQRT2, 1);
  });

  it("reports no pitch for silence", () => {
    expect(readFrame(new Float32Array(2048), SAMPLE_RATE).frequency).toBeNull();
  });

  it("reports no pitch for random noise", () => {
    expect(readFrame(noise(0.3), SAMPLE_RATE).frequency).toBeNull();
  });
});

describe("rootMeanSquare and noiseGate", () => {
  it("measures loudness", () => {
    expect(rootMeanSquare(new Float32Array([0.5, -0.5]))).toBeCloseTo(0.5);
    expect(rootMeanSquare(new Float32Array())).toBe(0);
  });

  it("never drops below the silence floor", () => {
    expect(noiseGate(0)).toBe(0.01);
  });

  it("asks for singing well above a noisy room", () => {
    expect(noiseGate(0.04)).toBeCloseTo(0.1);
  });
});

describe("summarizePitch", () => {
  const gate = 0.05;

  it("is silent when nothing clear was heard", () => {
    expect(summarizePitch([quiet, quiet, quiet], gate, 600)).toEqual({
      status: "silent"
    });
  });

  it("ignores clear readings quieter than the room gate", () => {
    const hum = Array.from({ length: 30 }, () => sung(262, 0.03));
    expect(summarizePitch(hum, gate, 600)).toEqual({ status: "silent" });
  });

  it("asks for a longer note when it was held too briefly", () => {
    const blip = [quiet, sung(262), sung(262), quiet];
    expect(summarizePitch(blip, gate, 600)).toEqual({
      status: "too_short",
      voicedMs: 2 * FRAME_MS
    });
  });

  it("skips the attack and grades the steady part of the note", () => {
    // Scooping up from 220 Hz, then holding 262 Hz with one stray reading.
    const readings = [
      sung(220),
      sung(230),
      sung(240),
      ...Array.from({ length: 12 }, () => sung(262)),
      sung(400),
      quiet
    ];
    const verdict = summarizePitch(readings, gate, 600);
    expect(verdict).toEqual({
      status: "heard",
      frequency: 262,
      voicedMs: 16 * FRAME_MS
    });
  });
});
