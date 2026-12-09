import { render, screen } from "@testing-library/react";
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
});
