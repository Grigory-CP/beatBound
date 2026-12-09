import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../App";
import { requestsSent, stubApi } from "../test/fakeApi";

// UI tests for "As a user I want to log in and see the appropriate protected
// content". The whole app is rendered and driven only through what the user
// sees; the backend is replaced by a stubbed fetch.

const TEACHER = { id: "t-1", role: "TEACHER", displayName: "Ms. Samira" };
const STUDENT = { id: "s-1", role: "STUDENT", displayName: "Nova" };

function openApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
  return userEvent.setup();
}

describe("Logging in", () => {
  it("takes a teacher to their home page with their classroom list", async () => {
    const fetchMock = stubApi({
      "POST /api/auth/login": { status: 200, body: { user: TEACHER } },
      "GET /api/auth/me": { status: 200, body: { user: TEACHER } },
      "GET /api/classrooms": {
        status: 200,
        body: {
          classrooms: [
            {
              class_id: 1,
              name: "Room 101",
              class_code: "K7MP2Q",
              is_active: true
            },
            {
              class_id: 2,
              name: "Choir",
              class_code: "R4TWX9",
              is_active: false
            }
          ]
        }
      },
      "GET /api/reports/classrooms/1": {
        status: 200,
        body: {
          classroom: { class_id: 1, name: "Room 101" },
          report: {
            average_score: 800,
            average_accuracy: 84,
            total_battles_won: 12,
            updated_at: null
          },
          student_count: 10,
          students: []
        }
      },
      "GET /api/reports/classrooms/2": {
        status: 200,
        body: {
          classroom: { class_id: 2, name: "Choir" },
          report: {
            average_score: 600,
            average_accuracy: 76,
            total_battles_won: 8,
            updated_at: null
          },
          student_count: 8,
          students: []
        }
      },
      "GET /api/leaderboards/global": {
        status: 200,
        body: { leaderboard: [] }
      }
    });
    const user = openApp("/login/teacher");

    await user.type(screen.getByLabelText("Email"), "samira@school.test");
    await user.type(screen.getByLabelText("Password"), "SchoolTest123!");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Welcome, Ms. Samira")).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Your classrooms" })
    ).toBeInTheDocument();
    expect(await screen.findByText("Room 101")).toBeInTheDocument();
    expect(screen.getByText("K7MP2Q")).toBeInTheDocument();
    expect(screen.getByText("Choir")).toBeInTheDocument();
    expect(screen.getByText("R4TWX9")).toBeInTheDocument();
    // A teacher sees no student content.
    expect(
      screen.queryByRole("heading", { name: "Level progress" })
    ).not.toBeInTheDocument();

    expect(requestsSent(fetchMock)).toEqual([
      "POST /api/auth/login",
      "GET /api/auth/me",
      "GET /api/classrooms",
      "GET /api/leaderboards/global",
      "GET /api/reports/classrooms/1",
      "GET /api/reports/classrooms/2"
    ]);
    const [, loginInit] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(loginInit?.body))).toEqual({
      identifier: "samira@school.test",
      password: "SchoolTest123!"
    });
    // Session cookies are httpOnly, so every call must send them.
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.credentials).toBe("include");
    }
  });

  it("takes a student to their dashboard", async () => {
    const fetchMock = stubApi({
      "POST /api/auth/login": { status: 200, body: { user: STUDENT } },
      "GET /api/auth/me": { status: 200, body: { user: STUDENT } },
      "GET /api/levels": {
        status: 200,
        body: { levels: [], character: { level: 1, xp: 0 } }
      },
      "GET /api/reports/me": {
        status: 200,
        body: {
          report: {
            total_score: 0,
            battles_played: 0,
            battles_won: 0,
            average_accuracy: 0
          },
          levels: [],
          struggling: []
        }
      },
      "GET /api/classrooms/mine": {
        status: 200,
        body: {
          classroom: {
            class_id: 1,
            name: "Room 101",
            teacher_name: "Ms. Samira",
            parent_link_code: "PARENT88"
          }
        }
      }
    });
    const user = openApp("/login/student");

    await user.type(screen.getByLabelText("Username"), "nova_sings");
    await user.type(screen.getByLabelText("Password"), "SchoolTest123!");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("heading", {
        name: "Let’s make music, Nova!"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Quest worlds" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your classrooms" })
    ).not.toBeInTheDocument();
    // The dashboard asks for its data right after it first renders, so on a
    // slow machine (CI) the heading can show before those requests start.
    await waitFor(() =>
      expect(requestsSent(fetchMock)).toEqual([
        "POST /api/auth/login",
        "GET /api/auth/me",
        "GET /api/levels",
        "GET /api/reports/me",
        "GET /api/classrooms/mine"
      ])
    );
  });

  it("shows an error and stays on the login page when the password is wrong", async () => {
    const fetchMock = stubApi({
      "POST /api/auth/login": {
        status: 401,
        body: {
          error: "invalid_login",
          message: "Wrong username/email or password"
        }
      }
    });
    const user = openApp("/login/teacher");

    await user.type(screen.getByLabelText("Email"), "samira@school.test");
    await user.type(screen.getByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByText("Wrong username/email or password.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(
      screen.getByRole("heading", { name: "Welcome back" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
    expect(screen.queryByText(/^Hi,/)).not.toBeInTheDocument();
    // No session refresh and no protected data after a failed login.
    expect(requestsSent(fetchMock)).toEqual(["POST /api/auth/login"]);
  });

  it("asks for missing details without contacting the server", async () => {
    const fetchMock = stubApi({});
    const user = openApp("/login/teacher");

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByText("Please enter your email.")).toBeInTheDocument();
    expect(screen.getByText("Please enter your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
