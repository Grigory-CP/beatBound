import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { stubApi } from "../test/fakeApi";
import LookPicker from "./LookPicker";

describe("Look picker (XP unlocks)", () => {
  it("only offers unlocked avatars and titles, and saves the choice", async () => {
    const fetchMock = stubApi({
      "PATCH /api/characters/me": {
        status: 200,
        body: {
          character: {
            level: 2,
            xp: 150,
            avatar: "frog-knight",
            title: "note-finder"
          }
        }
      }
    });
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <LookPicker
        level={2}
        current={{ avatar: "pip", title: "newcomer" }}
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    );

    expect(screen.getByRole("button", { name: /Wizard/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Stage Star/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /Frog Knight/ }));
    await user.click(screen.getByRole("radio", { name: "Note Finder" }));
    await user.click(screen.getByRole("button", { name: "Save my look" }));

    const [, init] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      avatar: "frog-knight",
      title: "note-finder"
    });
    expect(onSaved).toHaveBeenCalledWith({
      avatar: "frog-knight",
      title: "note-finder"
    });
  });
});
