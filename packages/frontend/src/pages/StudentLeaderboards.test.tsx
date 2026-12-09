import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { requestsSent, stubApi } from "../test/fakeApi";
import StudentLeaderboards from "./StudentLeaderboards";

describe("Student leaderboards", () => {
  it("shows the student's class position and global classroom ranks", async () => {
    stubApi({
      "GET /api/classrooms/mine": {
        status: 200,
        body: {
          classroom: {
            class_id: 7,
            name: "Rhythm Explorers",
            teacher_name: "Ms. S"
          }
        }
      },
      "GET /api/leaderboards/global": {
        status: 200,
        body: {
          leaderboard: [
            {
              rank: 1,
              class_id: 7,
              name: "Rhythm Explorers",
              student_count: 12,
              average_xp: 350,
              average_accuracy: 88,
              total_battles_won: 30
            }
          ]
        }
      },
      "GET /api/leaderboards/classroom/7": {
        status: 200,
        body: {
          leaderboard: [
            {
              rank: 1,
              user_id: "s-1",
              display_name: "Nova",
              level: 3,
              xp: 240,
              total_score: 1200,
              average_accuracy: 91,
              is_me: true
            }
          ]
        }
      }
    });
    render(
      <MemoryRouter>
        <StudentLeaderboards />
      </MemoryRouter>
    );

    const classBoard = await screen.findByRole("heading", {
      name: "Rhythm Explorers"
    });
    const classCard = classBoard.closest("section");
    expect(classCard).not.toBeNull();
    expect(within(classCard!).getByText("Nova")).toBeInTheDocument();
    expect(within(classCard!).getByText("240 XP")).toBeInTheDocument();
    expect(screen.getByText("350 avg XP")).toBeInTheDocument();
    expect(screen.getByText("350 avg XP").closest("li")).toHaveAttribute(
      "data-me",
      "true"
    );
  });

  it("explains how to get class ranks after the class was deleted", async () => {
    const fetchMock = stubApi({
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
      },
      "GET /api/leaderboards/global": {
        status: 200,
        body: { leaderboard: [] }
      }
    });
    render(
      <MemoryRouter>
        <StudentLeaderboards />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(
        "Join a class with a code from your teacher to see your class ranks."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "No class yet" })
    ).toBeInTheDocument();
    expect(
      requestsSent(fetchMock).some((sent) =>
        sent.includes("/api/leaderboards/classroom")
      )
    ).toBe(false);
  });
});
