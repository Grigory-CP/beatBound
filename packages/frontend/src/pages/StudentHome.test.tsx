import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { requestsSent, stubApi, type FakeResponse } from "../test/fakeApi";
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

function renderHome(extraRoutes: Record<string, FakeResponse> = {}) {
  const routes: Record<string, FakeResponse> = {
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
    },
    ...extraRoutes
  };
  const fetchMock = stubApi(routes);
  const onLogout = vi.fn();
  render(
    <MemoryRouter initialEntries={["/home"]}>
      <StudentHome displayName="Nova Kim" onLogout={onLogout} />
    </MemoryRouter>
  );
  return { onLogout, user: userEvent.setup(), fetchMock, routes };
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

  describe("when the teacher archived the class", () => {
    const archived = {
      "GET /api/classrooms/mine": {
        status: 200,
        body: {
          classroom: {
            class_id: 7,
            name: "Rhythm Explorers",
            teacher_name: "Ms. Samira",
            is_active: false,
            parent_link_code: "PARENT88"
          }
        }
      }
    };

    it("doesn't show the class-ended note for an active class", async () => {
      renderHome();

      expect(await screen.findByText("Rhythm Explorers")).toBeInTheDocument();
      expect(
        screen.queryByText("Your class has ended.")
      ).not.toBeInTheDocument();
    });

    it("explains that the class ended and rejects an unknown code", async () => {
      const { user } = renderHome({
        ...archived,
        "PATCH /api/classrooms/mine": {
          status: 404,
          body: {
            error: "invalid_class_code",
            message: "That class code doesn't exist"
          }
        }
      });

      expect(
        await screen.findByText("Your class has ended.")
      ).toBeInTheDocument();
      const input = screen.getByLabelText("New class code");
      await user.type(input, "abc");
      await user.click(screen.getByRole("button", { name: "Join class" }));
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Class codes are 6 letters and numbers."
      );

      await user.type(input, "123");
      await user.click(screen.getByRole("button", { name: "Join class" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "That class code doesn't work. Check it with your teacher."
      );
    });

    it("joins a new class with its code and keeps the student's progress", async () => {
      const { user, fetchMock } = renderHome({
        ...archived,
        "PATCH /api/classrooms/mine": {
          status: 200,
          body: {
            classroom: {
              class_id: 9,
              name: "Room 202",
              teacher_name: "Mr. Ortiz",
              is_active: true,
              parent_link_code: "PARENT88"
            }
          }
        }
      });

      await user.type(await screen.findByLabelText("New class code"), "r2d2c3");
      await user.click(screen.getByRole("button", { name: "Join class" }));

      expect(await screen.findByRole("status")).toHaveTextContent(
        "You joined Room 202."
      );
      expect(screen.getByText("Teacher: Mr. Ortiz")).toBeInTheDocument();
      expect(
        screen.queryByText("Your class has ended.")
      ).not.toBeInTheDocument();
      const patch = fetchMock.mock.calls.find(
        ([input, init]) =>
          String(input) === "/api/classrooms/mine" && init?.method === "PATCH"
      );
      expect(JSON.parse(String(patch?.[1]?.body))).toEqual({
        class_code: "R2D2C3"
      });
      expect(requestsSent(fetchMock)).toContain("PATCH /api/classrooms/mine");
    });

    it("says when an archived class disappears", async () => {
      renderHome({
        "GET /api/classrooms/mine": {
          status: 200,
          body: {
            classroom: {
              ...archived["GET /api/classrooms/mine"].body.classroom,
              archived_at: "2026-12-01T12:00:00Z"
            }
          }
        }
      });

      expect(
        await screen.findByText(
          /On Dec 31, 2026 this class disappears from your dashboard\./
        )
      ).toBeInTheDocument();
    });

    it("shows the deleted-class note and still shows the parent code", async () => {
      renderHome({
        "GET /api/classrooms/mine": {
          status: 200,
          body: {
            classroom: {
              class_id: null,
              name: null,
              teacher_name: null,
              is_active: false,
              archived_at: null,
              parent_link_code: "PARENT88"
            }
          }
        }
      });

      expect(
        await screen.findByText("Your teacher deleted your class.")
      ).toBeInTheDocument();
      expect(screen.getByText("No class yet")).toBeInTheDocument();
      expect(screen.queryByText(/Teacher:/)).not.toBeInTheDocument();
      expect(screen.getByLabelText("Parent code")).toHaveTextContent(
        "PARENT88"
      );
      expect(screen.getByLabelText("New class code")).toBeInTheDocument();
    });
  });
});
