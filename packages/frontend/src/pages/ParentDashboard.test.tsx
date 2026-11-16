import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../App";
import ParentDashboard from "./ParentDashboard";
import { parentDashboardMock } from "../mocks/dashboard";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe("Parent dashboard (mock data)", () => {
  it("shows the child's week, stats and new badge", () => {
    renderAt("/parent");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "A little star power, just for your kid."
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Nova’s week")).toBeInTheDocument();
    expect(screen.getByText("Rhythm Ranger")).toBeInTheDocument();

    const stats = screen.getByRole("region", { name: "This week at a glance" });
    expect(within(stats).getByText("48m")).toBeInTheDocument();
    expect(within(stats).getByText("88%")).toBeInTheDocument();
    expect(within(stats).getByText("6")).toBeInTheDocument();
    expect(within(stats).getByText("6 days")).toBeInTheDocument();
  });

  it("describes the weekly chart for screen readers and counts practice days", () => {
    renderAt("/parent");

    expect(
      screen.getByText(/Practice minutes by day: Mon 7, Tue 11/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Five practice days this week/)
    ).toBeInTheDocument();
  });

  it("marks the current tab and moves to a placeholder tab", async () => {
    const user = userEvent.setup();
    renderAt("/parent");

    const nav = screen.getByRole("navigation", { name: "Dashboard sections" });
    expect(
      within(nav).getByRole("link", { name: "Dashboard" })
    ).toHaveAttribute("aria-current", "page");

    await user.click(within(nav).getByRole("link", { name: "Progress" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Progress" })
    ).toBeInTheDocument();
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    // The placeholder page renders its own header, so look the nav up again.
    const newNav = screen.getByRole("navigation", {
      name: "Dashboard sections"
    });
    expect(
      within(newNav).getByRole("link", { name: "Progress" })
    ).toHaveAttribute("aria-current", "page");
  });

  it("hides the badge and uses the singular when there's one practice day", () => {
    render(
      <MemoryRouter>
        <ParentDashboard
          data={{
            ...parentDashboardMock,
            newBadge: null,
            week: parentDashboardMock.week.map((d, i) => ({
              ...d,
              minutes: i === 0 ? 10 : 0
            }))
          }}
        />
      </MemoryRouter>
    );

    expect(screen.queryByText("New badge")).not.toBeInTheDocument();
    expect(screen.getByText(/One practice day this week/)).toBeInTheDocument();
  });
});
