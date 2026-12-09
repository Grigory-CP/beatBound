import { describe, expect, it } from "vitest";
import { summarizeChallengeStats } from "../../src/services/reports.service.js";

describe("summarizeChallengeStats", () => {
  it("aggregates attempts, pass rate and accuracy with hardest levels first", () => {
    const result = summarizeChallengeStats([
      {
        levels: [
          {
            level_number: 1,
            title: "Warm-Up Meadow",
            type: "PITCH",
            attempts: 1,
            completed: true,
            best_accuracy: 90
          },
          {
            level_number: 2,
            title: "Note Forest",
            type: "RHYTHM",
            attempts: 3,
            completed: false,
            best_accuracy: 60
          }
        ]
      },
      {
        levels: [
          {
            level_number: 1,
            title: "Warm-Up Meadow",
            type: "PITCH",
            attempts: 2,
            completed: true,
            best_accuracy: 80
          },
          {
            level_number: 2,
            title: "Note Forest",
            type: "RHYTHM",
            attempts: 1,
            completed: true,
            best_accuracy: 75
          }
        ]
      }
    ]);

    expect(result).toEqual([
      {
        level_number: 2,
        title: "Note Forest",
        type: "RHYTHM",
        attempts: 4,
        students_attempted: 2,
        pass_rate: 50,
        average_best_accuracy: 67.5
      },
      {
        level_number: 1,
        title: "Warm-Up Meadow",
        type: "PITCH",
        attempts: 3,
        students_attempted: 2,
        pass_rate: 100,
        average_best_accuracy: 85
      }
    ]);
  });
});
