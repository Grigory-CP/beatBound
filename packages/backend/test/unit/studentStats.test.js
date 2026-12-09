import { describe, expect, it } from "vitest";
import { studentStats } from "../../src/services/studentStats.service.js";

const WORLDS = [
  { level_number: 2, title: "Note Forest", type: "RHYTHM" },
  { level_number: 1, title: "Warm-Up Meadow", type: "PITCH" },
  { level_number: 3, title: "Echo Cavern", type: "PITCH" }
];
const row = (level, type, fields) => ({
  best_accuracy: 0,
  attempts: 1,
  completed: false,
  last_played_at: null,
  challenge: { level_number: level, type },
  ...fields
});

describe("studentStats", () => {
  it("finds the first world not cleared and counts cleared worlds", () => {
    const stats = studentStats({
      worlds: WORLDS,
      progress: [row(1, "PITCH", { completed: true, best_accuracy: 90 })]
    });
    expect(stats.current_world).toEqual({
      level_number: 2,
      title: "Note Forest"
    });
    expect(stats.worlds_cleared).toBe(1);
  });

  it("has no current world once every world is cleared", () => {
    const stats = studentStats({
      worlds: WORLDS,
      progress: [1, 2, 3].map((level) =>
        row(level, level === 2 ? "RHYTHM" : "PITCH", { completed: true })
      )
    });
    expect(stats.current_world).toBeNull();
    expect(stats.worlds_cleared).toBe(3);
    expect(stats.needs_help).toBe(false);
  });

  it("averages best accuracy separately for pitch and rhythm worlds played", () => {
    const stats = studentStats({
      worlds: WORLDS,
      progress: [
        row(1, "PITCH", { completed: true, best_accuracy: 90 }),
        row(3, "PITCH", { best_accuracy: 61 }),
        row(2, "RHYTHM", { best_accuracy: 55.5 })
      ]
    });
    expect(stats.pitch_accuracy).toBe(75.5);
    expect(stats.rhythm_accuracy).toBe(55.5);
  });

  it("leaves an accuracy empty when that kind of world wasn't played", () => {
    const stats = studentStats({
      worlds: WORLDS,
      progress: [row(1, "PITCH", { best_accuracy: 40, attempts: 1 })]
    });
    expect(stats.rhythm_accuracy).toBeNull();
  });

  it("flags a student with 3 or more tries on the current world", () => {
    const base = { worlds: WORLDS };
    expect(
      studentStats({ ...base, progress: [row(1, "PITCH", { attempts: 2 })] })
        .needs_help
    ).toBe(false);
    const stuck = studentStats({
      ...base,
      progress: [row(1, "PITCH", { attempts: 3 })]
    });
    expect(stuck.needs_help).toBe(true);
    expect(stuck.current_world_attempts).toBe(3);
  });

  it("adds up finished battles this week and takes the latest play time", () => {
    const stats = studentStats({
      worlds: WORLDS,
      lastPlayedAt: "2026-12-07T10:00:00Z",
      progress: [row(1, "PITCH", { last_played_at: "2026-12-08T10:00:00Z" })],
      battles: [
        {
          started_at: "2026-12-08T10:00:00Z",
          ended_at: "2026-12-08T10:04:30Z"
        },
        {
          started_at: "2026-12-09T09:00:00Z",
          ended_at: "2026-12-09T09:02:00Z"
        },
        // still running: counts for last played, not for minutes
        { started_at: "2026-12-09T11:00:00Z", ended_at: null }
      ]
    });
    expect(stats.minutes_this_week).toBe(7);
    expect(stats.last_played_at).toBe("2026-12-09T11:00:00.000Z");
  });

  it("returns empty stats for a student who never played", () => {
    expect(studentStats({ worlds: WORLDS })).toEqual({
      current_world: { level_number: 1, title: "Warm-Up Meadow" },
      worlds_cleared: 0,
      last_played_at: null,
      minutes_this_week: 0,
      pitch_accuracy: null,
      rhythm_accuracy: null,
      current_world_attempts: 0,
      needs_help: false
    });
  });
});
