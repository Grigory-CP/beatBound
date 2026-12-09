import { describe, expect, it } from "vitest";
import { playedMinutes } from "../../src/services/battles.service.js";

describe("playedMinutes", () => {
  it("rounds a completed battle up to whole minutes", () => {
    expect(
      playedMinutes({
        started_at: "2026-12-08T12:00:00.000Z",
        ended_at: "2026-12-08T12:01:01.000Z"
      })
    ).toBe(2);
  });

  it("counts a short battle as one minute", () => {
    expect(
      playedMinutes({
        started_at: "2026-12-08T12:00:00.000Z",
        ended_at: "2026-12-08T12:00:08.000Z"
      })
    ).toBe(1);
  });

  it("caps implausibly long or invalid sessions", () => {
    expect(
      playedMinutes({
        started_at: "2026-12-08T12:00:00.000Z",
        ended_at: "2026-12-08T14:00:00.000Z"
      })
    ).toBe(60);
    expect(playedMinutes({ started_at: "bad", ended_at: "bad" })).toBe(1);
  });
});
