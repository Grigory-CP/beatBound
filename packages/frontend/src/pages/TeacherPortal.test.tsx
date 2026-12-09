import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { requestsSent, stubApi, type FakeResponse } from "../test/fakeApi";
import TeacherPortal from "./TeacherPortal";

const STUDENT_ID = "11111111-1111-4111-8111-111111111111";

describe("Teacher reports", () => {
  it("shows struggling challenges and opens a student's level report", async () => {
    stubApi({
      "GET /api/classrooms": {
        status: 200,
        body: {
          classrooms: [
            {
              class_id: 7,
              name: "Rhythm Explorers",
              class_code: "K7MP2Q",
              is_active: true
            }
          ]
        }
      },
      "GET /api/reports/classrooms/7": {
        status: 200,
        body: {
          classroom: { class_id: 7, name: "Rhythm Explorers" },
          report: {
            average_score: 700,
            average_xp: 100,
            average_accuracy: 77,
            total_battles_won: 4,
            updated_at: null
          },
          student_count: 1,
          students: [
            {
              user_id: STUDENT_ID,
              username: "nova",
              display_name: "Nova",
              level: 2,
              xp: 100,
              total_score: 700,
              battles_played: 4,
              battles_won: 2,
              average_accuracy: 77,
              current_world: { level_number: 2, title: "Note Forest" },
              worlds_cleared: 1,
              last_played_at: new Date().toISOString(),
              minutes_this_week: 18,
              pitch_accuracy: 90,
              rhythm_accuracy: 58,
              current_world_attempts: 4,
              needs_help: true
            }
          ]
        }
      },
      "GET /api/leaderboards/global": {
        status: 200,
        body: { leaderboard: [] }
      },
      "GET /api/leaderboards/classroom/7": {
        status: 200,
        body: { leaderboard: [] }
      },
      "GET /api/reports/classrooms/7/challenges": {
        status: 200,
        body: {
          challenges: [
            {
              level_number: 2,
              title: "Note Forest",
              type: "RHYTHM",
              attempts: 4,
              students_attempted: 1,
              pass_rate: 0,
              average_best_accuracy: 62
            }
          ]
        }
      },
      [`GET /api/reports/students/${STUDENT_ID}`]: {
        status: 200,
        body: {
          student: {
            user_id: STUDENT_ID,
            display_name: "Nova",
            level: 2,
            xp: 100
          },
          report: {
            total_score: 700,
            battles_played: 4,
            battles_won: 2,
            average_accuracy: 77
          },
          levels: [
            {
              level_number: 2,
              title: "Note Forest",
              type: "RHYTHM",
              best_score: 700,
              best_accuracy: 62,
              attempts: 4,
              completed: false,
              last_played_at: null
            }
          ],
          struggling: []
        }
      }
    });
    render(
      <MemoryRouter initialEntries={["/home/reports"]}>
        <TeacherPortal
          displayName="Ms. Samira"
          view="reports"
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(await screen.findByText("0% pass")).toBeInTheDocument();
    expect(screen.getByText("4 total attempts")).toBeInTheDocument();
    expect(await screen.findByText("Level 2 · 100 XP")).toBeInTheDocument();
    expect(screen.queryByText(/points/)).not.toBeInTheDocument();
    expect(screen.getByText("62%")).toBeInTheDocument();
    expect(
      screen.getByText("Average XP").closest(".stat-card")
    ).toHaveTextContent("100");
    expect(
      screen.getByText(
        "See who is progressing and who may need a little support."
      )
    ).toBeInTheDocument();

    const stats = screen.getByRole("table");
    const nova = within(stats).getByRole("row", { name: /Nova/ });
    expect(nova).toHaveTextContent("Needs help");
    expect(nova).toHaveTextContent("2. Note Forest (4 tries)");
    expect(nova).toHaveTextContent("Today");
    expect(nova).toHaveTextContent("18 min");
    expect(nova).toHaveTextContent("90%");
    expect(nova).toHaveTextContent("58%");
    expect(
      screen.getByText(
        "1 student needs help: 3 or more tries on their current world."
      )
    ).toBeInTheDocument();
  });
});

describe("Teacher archives and restores classes", () => {
  function classRoutes(isActive: boolean) {
    const room = {
      class_id: 7,
      name: "Rhythm Explorers",
      class_code: "K7MP2Q",
      is_active: isActive,
      archived_at: isActive ? null : "2026-12-01T12:00:00Z"
    };
    return {
      "GET /api/classrooms": { status: 200, body: { classrooms: [room] } },
      "GET /api/reports/classrooms/7": {
        status: 200,
        body: {
          classroom: { class_id: 7, name: "Rhythm Explorers" },
          report: {
            average_score: 0,
            average_accuracy: 0,
            total_battles_won: 0,
            updated_at: null
          },
          student_count: 0,
          students: []
        }
      },
      "GET /api/leaderboards/global": {
        status: 200,
        body: { leaderboard: [] }
      },
      "GET /api/leaderboards/classroom/7": {
        status: 200,
        body: { leaderboard: [] }
      },
      "GET /api/reports/classrooms/7/challenges": {
        status: 200,
        body: { challenges: [] }
      },
      "PATCH /api/classrooms/7": {
        status: 200,
        body: { classroom: { ...room, is_active: !isActive } }
      }
    };
  }

  function renderClasses() {
    render(
      <MemoryRouter initialEntries={["/home/classes"]}>
        <TeacherPortal
          displayName="Ms. Samira"
          view="classes"
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );
  }

  it("asks before archiving and explains what happens", async () => {
    const routes = classRoutes(true);
    const fetchMock = stubApi(routes);
    const user = userEvent.setup();
    renderClasses();

    await user.click(await screen.findByRole("button", { name: "Archive" }));
    expect(
      screen.getByText(/Create classes, share their join codes/)
    ).toBeInTheDocument();
    const confirm = screen.getByRole("group", {
      name: "Archive Rhythm Explorers?"
    });
    expect(confirm).toHaveTextContent(
      "Students keep their progress and can still play; the class code stops working. You can restore it within 30 days; after that it is deleted automatically."
    );
    expect(requestsSent(fetchMock)).not.toContain("PATCH /api/classrooms/7");

    await user.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("group")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Archive" }));
    Object.assign(routes, classRoutes(false));
    await user.click(
      screen.getByRole("button", { name: "Archive Rhythm Explorers" })
    );

    expect(
      await screen.findByRole("button", { name: "Restore Rhythm Explorers" })
    ).toBeInTheDocument();
    const patch = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input) === "/api/classrooms/7" && init?.method === "PATCH"
    );
    expect(JSON.parse(String(patch?.[1]?.body))).toEqual({ is_active: false });
  });

  it("restores an archived class", async () => {
    const routes = classRoutes(false);
    const fetchMock = stubApi(routes);
    const user = userEvent.setup();
    renderClasses();

    const restore = await screen.findByRole("button", {
      name: "Restore Rhythm Explorers"
    });
    expect(screen.getByText(/Archived/)).toBeInTheDocument();
    Object.assign(routes, classRoutes(true));
    await user.click(restore);

    expect(
      await screen.findByRole("button", { name: "Archive" })
    ).toBeInTheDocument();
    const patch = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input) === "/api/classrooms/7" && init?.method === "PATCH"
    );
    expect(JSON.parse(String(patch?.[1]?.body))).toEqual({ is_active: true });
  });

  it("shows when an archived class is deleted and warns before deleting it", async () => {
    const routes: Record<string, FakeResponse> = {
      ...classRoutes(false),
      "DELETE /api/classrooms/7": {
        status: 200,
        body: { class_id: 7, deleted: true }
      }
    };
    const fetchMock = stubApi(routes);
    const user = userEvent.setup();
    renderClasses();

    expect(
      await screen.findByText(/Deleted automatically on Dec 31, 2026/)
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete class" }));
    const warning = screen.getByRole("group", {
      name: "Delete Rhythm Explorers?"
    });
    expect(warning).toHaveTextContent("This can't be undone.");
    expect(warning).toHaveTextContent(
      "they will no longer see Rhythm Explorers, its teacher or its class leaderboard"
    );
    expect(requestsSent(fetchMock)).not.toContain("DELETE /api/classrooms/7");

    routes["GET /api/classrooms"] = { status: 200, body: { classrooms: [] } };
    await user.click(
      within(warning).getByRole("button", {
        name: "Delete Rhythm Explorers for good"
      })
    );

    expect(requestsSent(fetchMock)).toContain("DELETE /api/classrooms/7");
    await waitFor(() =>
      expect(screen.queryByText("Rhythm Explorers")).not.toBeInTheDocument()
    );
  });
});
