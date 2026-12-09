import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { requestsSent, stubApi } from "../test/fakeApi";
import BattleArena from "./BattleArena";

const level = {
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
  config: {
    beat_pattern: [0, 1000, 2000, 3000],
    tempo_bpm: 60,
    timing_window_ms: 200
  }
};

const battle = {
  battle_id: 42,
  status: "ACTIVE",
  outcome: null,
  level_number: 2,
  challenge_type: "RHYTHM",
  round_limit: 6,
  enemy: {
    enemy_id: 1,
    name: "Off-Key Goblin",
    max_health: 60,
    attack_power: 8,
    sprite_url: null
  },
  player_health: 100,
  player_max_health: 100,
  enemy_health: 60,
  score: 0,
  accuracy: 0,
  turns: 0
};

describe("Battle arena", () => {
  it("loads a level and starts its battle", async () => {
    const fetchMock = stubApi({
      "GET /api/levels/2": { status: 200, body: level },
      "POST /api/battles": { status: 201, body: { battle } }
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/battle/2"]}>
        <Routes>
          <Route path="/battle/:levelNumber" element={<BattleArena />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", { name: "Note Forest" })
    ).toBeInTheDocument();
    expect(screen.getByText("6 rounds")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start battle" }));

    expect(
      await screen.findByRole("progressbar", { name: "You health" })
    ).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByRole("heading", { name: "60 BPM" })).toBeInTheDocument();
    expect(requestsSent(fetchMock)).toEqual([
      "GET /api/levels/2",
      "POST /api/battles"
    ]);
  });
});
