import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { isMusicMuted, setMusicMuted } from "../audio/music";
import MusicToggle from "./MusicToggle";

describe("Music toggle", () => {
  it("mutes and unmutes the music and remembers the choice", async () => {
    setMusicMuted(false);
    const user = userEvent.setup();
    render(<MusicToggle />);

    await user.click(screen.getByRole("button", { name: "Turn music off" }));
    expect(isMusicMuted()).toBe(true);
    expect(window.localStorage.getItem("bb_music_muted")).toBe("1");

    const unmute = screen.getByRole("button", { name: "Turn music on" });
    expect(unmute).toHaveAttribute("aria-pressed", "true");
    await user.click(unmute);
    expect(isMusicMuted()).toBe(false);
    expect(window.localStorage.getItem("bb_music_muted")).toBe("0");
  });
});
