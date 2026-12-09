import { describe, expect, it } from "vitest";
import {
  AVATARS,
  avatarFor,
  levelForXp,
  titleFor,
  unlocksBetween
} from "./cosmetics";

describe("XP unlocks", () => {
  it("turns XP into a level (100 XP per level)", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(600)).toBe(7);
  });

  it("lists what a level-up unlocks", () => {
    const unlocks = unlocksBetween(1, 2);
    expect(unlocks.avatars.map((item) => item.id)).toEqual(["frog-knight"]);
    expect(unlocks.titles.map((item) => item.id)).toEqual(["note-finder"]);
    expect(unlocksBetween(3, 3)).toEqual({ avatars: [], titles: [] });
  });

  it("starts everyone with three avatars and falls back to the first", () => {
    expect(AVATARS.filter((item) => item.level === 1)).toHaveLength(3);
    expect(avatarFor("nope").id).toBe("pip");
    expect(avatarFor(undefined).id).toBe("pip");
    expect(titleFor(null).name).toBe("Newcomer");
  });
});
