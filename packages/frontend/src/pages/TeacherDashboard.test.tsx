import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../App";
import TeacherDashboard from "./TeacherDashboard";
import { teacherDashboardMock } from "../mocks/dashboard";

function renderTeacher(now: Date, data = teacherDashboardMock) {
  return render(
    <MemoryRouter>
      <TeacherDashboard now={now} data={data} />
    </MemoryRouter>
  );
}

describe("Teacher dashboard (mock data)", () => {
  it("greets the teacher with today's date and time of day", () => {
    renderTeacher(new Date(2026, 10, 16, 9, 30));

    expect(screen.getByText("Monday, November 16")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Good morning, Ms. Samira"
      })
    ).toBeInTheDocument();
  });

  it("says good evening after 6 PM", () => {
    renderTeacher(new Date(2026, 10, 16, 19, 0));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Good evening, Ms. Samira"
      })
    ).toBeInTheDocument();
  });

  it("lists each classroom with its students, schedule and accuracy", () => {
    renderTeacher(new Date(2026, 10, 16, 9, 30));

    const stats = screen.getByRole("region", {
      name: "Your classes at a glance"
    });
    expect(within(stats).getByText("28")).toBeInTheDocument();
    expect(within(stats).getByText("82%")).toBeInTheDocument();

    const rooms = screen.getByRole("region", {
      name: "Keep every learner in rhythm"
    });
    const links = within(rooms).getAllByRole("link", { name: /students/ });
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveTextContent("Rhythm Explorers");
    expect(links[0]).toHaveTextContent("12 students · Mon & Wed · 3:30 PM");
    expect(links[0]).toHaveTextContent("84%");
  });

  it("shows a message when there are no classrooms", () => {
    renderTeacher(new Date(2026, 10, 16, 9, 30), {
      ...teacherDashboardMock,
      classrooms: []
    });

    expect(screen.getByText(/No classrooms yet/)).toBeInTheDocument();
  });

  it("opens the Reports tab from the class report button", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/teacher"]}>
        <App />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("link", { name: "Open class report" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Reports" })
    ).toBeInTheDocument();
  });
});
