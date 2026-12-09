import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { stubApi } from "../test/fakeApi";
import AppHeader from "./AppHeader";
import StudentHeader from "./StudentHeader";

describe("Shared top bar", () => {
  it("shows the role's tabs, marks the current one and logs out from the menu", async () => {
    const onLogout = vi.fn();
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/home/classes"]}>
        <AppHeader
          items={[
            { label: "Dashboard", to: "/home", end: true },
            { label: "Classes", to: "/home/classes" },
            { label: "Reports", to: "/home/reports" }
          ]}
          navLabel="Dashboard sections"
          homeTo="/home"
          displayName="Ms. Lee"
          onLogout={onLogout}
        />
      </MemoryRouter>
    );

    const nav = screen.getByRole("navigation", { name: "Dashboard sections" });
    expect(within(nav).getByRole("link", { name: "Classes" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      within(nav).getByRole("link", { name: "Dashboard" })
    ).not.toHaveAttribute("aria-current");

    const avatar = screen.getByRole("button", {
      name: "Account menu for Ms. Lee"
    });
    expect(avatar).toHaveTextContent("ML");
    await user.click(avatar);
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(onLogout).toHaveBeenCalledOnce();
  });

  it("loads the student's name and level when the page does not pass them", async () => {
    stubApi({
      "GET /api/auth/me": {
        status: 200,
        body: { user: { id: "u1", role: "STUDENT", displayName: "Nova K." } }
      },
      "GET /api/characters/me": {
        status: 200,
        body: {
          character: { level: 3, xp: 245, avatar: "sunny", title: "newcomer" }
        }
      }
    });
    render(
      <MemoryRouter initialEntries={["/battle/2"]}>
        <StudentHeader />
      </MemoryRouter>
    );

    expect(await screen.findByText("Lv 3")).toBeInTheDocument();
    expect(screen.getByText("45/100 XP")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Level progress" })
    ).toHaveAttribute("aria-valuenow", "45");
    expect(
      await screen.findByRole("button", { name: "Account menu for Nova K." })
    ).toBeInTheDocument();
  });
});
