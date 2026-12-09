import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { stubApi } from "../test/fakeApi";
import QuestMap from "./QuestMap";

const levels = [
  {
    challenge_id: 1,
    type: "PITCH",
    title: "Warm-Up Meadow",
    description: "Match a comfortable starting note.",
    level_number: 1,
    difficulty: 1,
    unlock_level: 1,
    xp_reward: 100,
    round_count: 6,
    is_boss: false,
    unlocked: true,
    completed: true,
    best_score: 900,
    best_accuracy: 92,
    attempts: 1
  },
  {
    challenge_id: 2,
    type: "RHYTHM",
    title: "Note Forest",
    description: "Keep four steady beats.",
    level_number: 2,
    difficulty: 1,
    unlock_level: 2,
    xp_reward: 100,
    round_count: 6,
    is_boss: false,
    unlocked: true,
    completed: false,
    best_score: 0,
    best_accuracy: 0,
    attempts: 0
  },
  {
    challenge_id: 3,
    type: "PITCH",
    title: "Echo Cavern",
    description: "Echo a three-note chord.",
    level_number: 3,
    difficulty: 2,
    unlock_level: 3,
    xp_reward: 100,
    round_count: 10,
    is_boss: true,
    unlocked: false,
    completed: false,
    best_score: 0,
    best_accuracy: 0,
    attempts: 0
  }
];

describe("Quest map", () => {
  it("shows persisted completion, the available quest, and locked bosses", async () => {
    stubApi({
      "GET /api/levels": {
        status: 200,
        body: { levels, character: { level: 2, xp: 100 } }
      }
    });
    render(
      <MemoryRouter>
        <QuestMap />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Choose your next quest" })
    ).toBeInTheDocument();
    expect(screen.getByText("1 of 3 worlds cleared")).toBeInTheDocument();

    const path = screen.getByRole("list", { name: "Music worlds" });
    const cards = within(path).getAllByRole("listitem");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Best accuracy 92%");
    expect(
      within(cards[1]).getByRole("link", { name: "Start quest" })
    ).toHaveAttribute("href", "/battle/2");
    expect(cards[2]).toHaveTextContent("Boss");
    expect(cards[2]).toHaveTextContent("Reach level 3");
  });
});
