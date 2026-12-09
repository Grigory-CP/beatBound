import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { stubApi } from "../test/fakeApi";
import StudentHome from "./StudentHome";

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
    best_accuracy: 90,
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

function renderHome() {
  stubApi({
    "GET /api/levels": {
      status: 200,
      body: { levels, character: { level: 2, xp: 100 } }
    },
    "GET /api/reports/me": {
      status: 200,
      body: {
        report: {
          total_score: 900,
          battles_played: 2,
          battles_won: 1,
          average_accuracy: 86
        },
        levels: [],
        struggling: []
      }
    },
    "GET /api/classrooms/mine": {
      status: 200,
      body: {
        classroom: {
          class_id: 7,
          name: "Rhythm Explorers",
          teacher_name: "Ms. Samira",
          parent_link_code: "PARENT88"
        }
      }
    }
  });
  const onLogout = vi.fn();
  render(
    <MemoryRouter initialEntries={["/home"]}>
      <StudentHome displayName="Nova Kim" onLogout={onLogout} />
    </MemoryRouter>
  );
  return { onLogout, user: userEvent.setup() };
}

describe("Student dashboard", () => {
  it("shows real XP and sends the student to their next quest", async () => {
    renderHome();

    expect(
      screen.getByRole("heading", { level: 1, name: "Let’s make music, Nova!" })
    ).toBeInTheDocument();
    expect(await screen.findAllByText("Level 2 · 100 XP")).toHaveLength(2);
    expect(
      screen.getByRole("link", { name: "Play Note Forest" })
    ).toHaveAttribute("href", "/quests");
  });

  it("shows completed, available, and locked quest worlds", async () => {
    renderHome();

    const region = screen.getByRole("region", { name: "Quest worlds" });
    expect(
      await within(region).findByText("Warm-Up Meadow")
    ).toBeInTheDocument();
    expect(within(region).getByText("Cleared")).toBeInTheDocument();
    expect(
      within(region).getByRole("link", { name: /Note Forest/ })
    ).toHaveAttribute("href", "/battle/2");
    expect(within(region).getByText("Reach level 3")).toBeInTheDocument();
  });

  it("shows persisted report and classroom data", async () => {
    renderHome();

    expect(await screen.findByText("1 of 6 cleared")).toBeInTheDocument();
    expect(screen.getByText("86%")).toBeInTheDocument();
    expect(screen.getByText("Rhythm Explorers")).toBeInTheDocument();
    expect(screen.getByText("Teacher: Ms. Samira")).toBeInTheDocument();
    expect(screen.getByText("Parent code: PARENT88")).toBeInTheDocument();
  });

  it("links to quests and leaderboards in the student navigation", () => {
    renderHome();
    const nav = screen.getByRole("navigation", { name: "Student" });
    expect(within(nav).getByRole("link", { name: "Quests" })).toHaveAttribute(
      "href",
      "/quests"
    );
    expect(
      within(nav).getByRole("link", { name: "Leaderboards" })
    ).toHaveAttribute("href", "/home/leaderboards");
  });

  it("logs out from the account menu, which closes on Escape", async () => {
    const { onLogout, user } = renderHome();
    const avatar = screen.getByRole("button", {
      name: "Account menu for Nova Kim"
    });

    await user.click(avatar);
    await user.keyboard("{Escape}");
    expect(avatar).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("app-account-menu")).toBeNull();
    await user.click(avatar);
    const menu = document.getElementById("app-account-menu");
    expect(menu).not.toBeNull();
    await user.click(within(menu!).getByRole("button", { name: "Log out" }));
    expect(onLogout).toHaveBeenCalledOnce();
  });
});
