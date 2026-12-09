import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { requestsSent, stubApi, type FakeResponse } from "../test/fakeApi";
import AccountSettings from "./AccountSettings";

function renderSettings(role: string, routes: Record<string, FakeResponse>) {
  const fetchMock = stubApi({
    // The student top bar loads the character on its own.
    "GET /api/characters/me": {
      status: 200,
      body: { character: { level: 2, xp: 100, avatar: null, title: null } }
    },
    ...routes
  });
  render(
    <MemoryRouter initialEntries={["/home/settings"]}>
      <AccountSettings role={role} displayName="Nova K." onLogout={vi.fn()} />
    </MemoryRouter>
  );
  return { fetchMock, user: userEvent.setup() };
}

const sentBody = (
  fetchMock: ReturnType<typeof stubApi>,
  path: string
): unknown => {
  const call = fetchMock.mock.calls.find(([input]) => String(input) === path);
  return JSON.parse(String(call?.[1]?.body));
};

describe("Settings page", () => {
  it("lets a teacher change their email after entering the current password", async () => {
    const { fetchMock, user } = renderSettings("TEACHER", {
      "GET /api/account": {
        status: 200,
        body: {
          account: {
            role: "TEACHER",
            display_name: "Ms. Samira",
            email: "samira@school.org"
          }
        }
      },
      "PATCH /api/account/email": {
        status: 200,
        body: { email: "samira@new.org" }
      }
    });

    const card = await screen.findByRole("region", { name: "Email" });
    expect(card).toHaveTextContent("You log in with samira@school.org.");
    await user.type(within(card).getByLabelText("New email"), "samira@new.org");
    await user.type(
      within(card).getByLabelText("Current password"),
      "right-password"
    );
    await user.click(
      within(card).getByRole("button", { name: "Change email" })
    );

    expect(await within(card).findByRole("status")).toHaveTextContent(
      "Log in with samira@new.org from now on."
    );
    expect(card).toHaveTextContent("You log in with samira@new.org.");
    expect(sentBody(fetchMock, "/api/account/email")).toEqual({
      email: "samira@new.org",
      current_password: "right-password"
    });
    expect(
      screen.queryByRole("region", { name: "Username" })
    ).not.toBeInTheDocument();
  });

  it("checks the new password twice and shows a wrong current password", async () => {
    const { fetchMock, user } = renderSettings("PARENT", {
      "GET /api/account": {
        status: 200,
        body: {
          account: { role: "PARENT", display_name: "Alex", email: "a@b.org" }
        }
      },
      "PATCH /api/account/password": {
        status: 401,
        body: {
          error: "wrong_password",
          message: "Your current password is wrong"
        }
      }
    });

    const card = await screen.findByRole("region", { name: "Password" });
    await user.type(within(card).getByLabelText("Current password"), "oops");
    await user.type(
      within(card).getByLabelText("New password"),
      "new-secret-9"
    );
    await user.type(
      within(card).getByLabelText("Repeat new password"),
      "new-secret-8"
    );
    await user.click(
      within(card).getByRole("button", { name: "Change password" })
    );
    expect(within(card).getByRole("alert")).toHaveTextContent(
      "The two new passwords don't match."
    );
    expect(requestsSent(fetchMock)).not.toContain(
      "PATCH /api/account/password"
    );

    await user.clear(within(card).getByLabelText("Repeat new password"));
    await user.type(
      within(card).getByLabelText("Repeat new password"),
      "new-secret-9"
    );
    await user.click(
      within(card).getByRole("button", { name: "Change password" })
    );
    expect(await within(card).findByRole("alert")).toHaveTextContent(
      "Your current password is wrong."
    );
  });

  it("warns students, shows today's limit and changes the username", async () => {
    const { fetchMock, user } = renderSettings("STUDENT", {
      "GET /api/account": {
        status: 200,
        body: {
          account: {
            role: "STUDENT",
            display_name: "Nova K.",
            username: "nova_k",
            daily_time_limit_min: 30,
            minutes_played_today: 12
          }
        }
      },
      "PATCH /api/account/username": {
        status: 200,
        body: { username: "nova_sings" }
      }
    });

    expect(await screen.findByRole("note")).toHaveTextContent(
      "Ask for help if you need it."
    );
    expect(
      screen.getByRole("region", { name: "Today's practice" })
    ).toHaveTextContent("18 of 30 minutes left today.");

    const card = screen.getByRole("region", { name: "Username" });
    expect(card).toHaveTextContent("You log in as nova_k.");
    await user.type(within(card).getByLabelText("New username"), "Nova_Sings");
    await user.type(
      within(card).getByLabelText("Current password"),
      "right-password"
    );
    await user.click(
      within(card).getByRole("button", { name: "Change username" })
    );

    expect(await within(card).findByRole("status")).toHaveTextContent(
      "Your new username is nova_sings."
    );
    expect(sentBody(fetchMock, "/api/account/username")).toEqual({
      username: "nova_sings",
      current_password: "right-password"
    });
    expect(
      screen.queryByRole("region", { name: "Email" })
    ).not.toBeInTheDocument();
  });

  it("tells a student without a limit that a parent can set one", async () => {
    renderSettings("STUDENT", {
      "GET /api/account": {
        status: 200,
        body: {
          account: {
            role: "STUDENT",
            display_name: "Nova K.",
            username: "nova_k",
            daily_time_limit_min: null,
            minutes_played_today: 5
          }
        }
      }
    });

    expect(
      await screen.findByRole("region", { name: "Today's practice" })
    ).toHaveTextContent("No daily limit. You've played 5 minutes today.");
  });
});
