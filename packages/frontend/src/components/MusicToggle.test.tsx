import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  getMusicState,
  playTrack,
  setMusicMuted,
  setMusicVolume
} from "../audio/music";
import MusicToggle from "./MusicToggle";

function saved() {
  return JSON.parse(window.localStorage.getItem("bb_music_settings") ?? "{}");
}

describe("Music controls", () => {
  it("mutes, sets the volume and picks a song, and remembers them", async () => {
    setMusicMuted(false);
    setMusicVolume(0.5);
    playTrack("battle");
    const user = userEvent.setup();
    render(<MusicToggle />);

    await user.click(screen.getByRole("button", { name: "Music settings" }));
    const slider = screen.getByRole("slider", { name: "Music volume" });
    expect(slider).toHaveValue("50");

    fireEvent.change(slider, { target: { value: "80" } });
    expect(getMusicState().volume).toBe(0.8);
    expect(screen.getByText("80%")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Battle music" }),
      "Final Stand"
    );
    expect(getMusicState().choices.battle).toBe("battle-3");

    await user.click(screen.getByRole("button", { name: "Turn music off" }));
    expect(getMusicState().muted).toBe(true);
    expect(slider).toBeDisabled();
    expect(saved()).toMatchObject({
      muted: true,
      volume: 0.8,
      choices: { battle: "battle-3" }
    });

    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Music settings" })
    ).not.toBeInTheDocument();
  });
});
