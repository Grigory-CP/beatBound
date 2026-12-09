import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { requestsSent, stubApi } from "../test/fakeApi";
import ParentPortal from "./ParentPortal";

const CHILD_ID = "11111111-1111-4111-8111-111111111111";

describe("Parent portal", () => {
  it("loads a linked child and saves the daily time limit", async () => {
    const fetchMock = stubApi({
      "GET /api/parents/children": {
        status: 200,
        body: {
          children: [
            {
              user_id: CHILD_ID,
              display_name: "Nova",
              level: 2,
              xp: 100
            }
          ]
        }
      },
      [`GET /api/parents/children/${CHILD_ID}/report`]: {
        status: 200,
        body: {
          student: { user_id: CHILD_ID, display_name: "Nova" },
          report: {
            total_score: 800,
            battles_played: 3,
            battles_won: 2,
            average_accuracy: 82
          },
          levels: [],
          struggling: []
        }
      },
      [`GET /api/parents/children/${CHILD_ID}/settings`]: {
        status: 200,
        body: {
          settings: {
            student_id: CHILD_ID,
            random_rewards_enabled: false,
            daily_time_limit_min: 15,
            updated_at: null
          }
        }
      },
      "PATCH /api/parents/settings": {
        status: 200,
        body: {
          settings: {
            student_id: CHILD_ID,
            random_rewards_enabled: false,
            daily_time_limit_min: 20,
            updated_at: "2026-12-08T18:00:00.000Z"
          }
        }
      }
    });
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/home/controls"]}>
        <ParentPortal
          displayName="Alex Kim"
          view="controls"
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    const limit = await screen.findByRole("combobox", {
      name: "Minutes per day"
    });
    expect(limit).toHaveValue("15");
    await user.selectOptions(limit, "20");
    await user.click(screen.getByRole("button", { name: "Save controls" }));

    expect(requestsSent(fetchMock)).toContain("PATCH /api/parents/settings");
    const patchCall = fetchMock.mock.calls.find(
      ([input, init]) =>
        String(input) === "/api/parents/settings" && init?.method === "PATCH"
    );
    expect(JSON.parse(String(patchCall?.[1]?.body))).toMatchObject({
      student_id: CHILD_ID,
      daily_time_limit_min: 20
    });
    expect(
      screen.queryByRole("checkbox", { name: /sound/i })
    ).not.toBeInTheDocument();
  });

  describe("linked children", () => {
    const MIA_ID = "22222222-2222-4222-8222-222222222222";
    const nova = { user_id: CHILD_ID, display_name: "Nova", level: 2, xp: 100 };
    const mia = { user_id: MIA_ID, display_name: "Mia", level: 1, xp: 0 };

    function childRoutes(id: string, name: string) {
      return {
        [`GET /api/parents/children/${id}/report`]: {
          status: 200,
          body: {
            student: { user_id: id, display_name: name },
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
        [`GET /api/parents/children/${id}/settings`]: {
          status: 200,
          body: {
            settings: {
              student_id: id,
              random_rewards_enabled: false,
              daily_time_limit_min: null,
              updated_at: null
            }
          }
        }
      };
    }

    function renderDashboard() {
      render(
        <MemoryRouter initialEntries={["/home"]}>
          <ParentPortal
            displayName="Alex Kim"
            view="dashboard"
            onLogout={vi.fn()}
          />
        </MemoryRouter>
      );
    }

    it("links another child from the dashboard while one is already linked", async () => {
      const routes = {
        "GET /api/parents/children": {
          status: 200,
          body: { children: [nova] }
        },
        "POST /api/parents/link": {
          status: 200,
          body: { child: { user_id: MIA_ID, display_name: "Mia" } }
        },
        ...childRoutes(CHILD_ID, "Nova"),
        ...childRoutes(MIA_ID, "Mia")
      };
      const fetchMock = stubApi(routes);
      const user = userEvent.setup();
      renderDashboard();

      const code = await screen.findByLabelText("Add another child");
      routes["GET /api/parents/children"] = {
        status: 200,
        body: { children: [mia, nova] }
      };
      await user.type(code, "m1ab2cd3");
      await user.click(screen.getByRole("button", { name: "Link child" }));

      expect(await screen.findByRole("status")).toHaveTextContent(
        "Mia is linked."
      );
      const linkCall = fetchMock.mock.calls.find(
        ([input]) => String(input) === "/api/parents/link"
      );
      expect(JSON.parse(String(linkCall?.[1]?.body))).toEqual({
        code: "M1AB2CD3"
      });
      expect(screen.getByRole("combobox", { name: "Child" })).toHaveValue(
        MIA_ID
      );
      expect(requestsSent(fetchMock)).toContain(
        `GET /api/parents/children/${MIA_ID}/report`
      );
    });

    it("asks before unlinking, then shows the next child", async () => {
      const routes = {
        "GET /api/parents/children": {
          status: 200,
          body: { children: [mia, nova] }
        },
        [`DELETE /api/parents/children/${MIA_ID}`]: {
          status: 200,
          body: { student_id: MIA_ID, settings_reset: true }
        },
        ...childRoutes(CHILD_ID, "Nova"),
        ...childRoutes(MIA_ID, "Mia")
      };
      const fetchMock = stubApi(routes);
      const user = userEvent.setup();
      renderDashboard();

      const panel = await screen.findByRole("region", {
        name: "Your children"
      });
      const unlinkButtons = within(panel).getAllByRole("button", {
        name: "Unlink"
      });
      await user.click(unlinkButtons[0]);

      const confirm = within(panel).getByRole("group", {
        name: "Unlink Mia?"
      });
      expect(confirm).toHaveTextContent("Mia will no longer be shown here.");
      expect(requestsSent(fetchMock)).not.toContain(
        `DELETE /api/parents/children/${MIA_ID}`
      );

      await user.click(within(confirm).getByRole("button", { name: "Cancel" }));
      expect(
        within(panel).queryByRole("group", { name: "Unlink Mia?" })
      ).not.toBeInTheDocument();

      await user.click(
        within(panel).getAllByRole("button", { name: "Unlink" })[0]
      );
      routes["GET /api/parents/children"] = {
        status: 200,
        body: { children: [nova] }
      };
      await user.click(screen.getByRole("button", { name: "Unlink Mia" }));

      expect(await screen.findByRole("status")).toHaveTextContent(
        "Mia is no longer linked."
      );
      expect(requestsSent(fetchMock)).toContain(
        `DELETE /api/parents/children/${MIA_ID}`
      );
      expect(
        await screen.findByRole("heading", { name: "Nova's latest quests" })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("combobox", { name: "Child" })
      ).not.toBeInTheDocument();
    });

    it("shows the link form again after the last child is unlinked", async () => {
      const routes = {
        "GET /api/parents/children": {
          status: 200,
          body: { children: [nova] }
        },
        [`DELETE /api/parents/children/${CHILD_ID}`]: {
          status: 200,
          body: { student_id: CHILD_ID, settings_reset: true }
        },
        ...childRoutes(CHILD_ID, "Nova")
      };
      stubApi(routes);
      const user = userEvent.setup();
      renderDashboard();

      await user.click(await screen.findByRole("button", { name: "Unlink" }));
      routes["GET /api/parents/children"] = {
        status: 200,
        body: { children: [] }
      };
      await user.click(screen.getByRole("button", { name: "Unlink Nova" }));

      expect(
        await screen.findByRole("heading", { name: "Link your child" })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Your children" })
      ).not.toBeInTheDocument();
    });
  });
});
