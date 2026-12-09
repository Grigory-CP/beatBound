import type { SpriteSheet } from "../components/Sprite";

// XP unlocks (US-03): avatars and leaderboard titles unlocked by character
// level. The backend (characters.service.js) checks the same ids and levels.
// Art: TinyRPG characters by Ansimuz (CC0), see docs/art-credits.md.

export interface Avatar {
  id: string;
  name: string;
  level: number;
  sheet: SpriteSheet;
}

export interface Title {
  id: string;
  name: string;
  level: number;
}

const sheet = (
  file: string,
  frames: number,
  width: number,
  height: number,
  fps = 6
): SpriteSheet => ({ src: `sprites/${file}.png`, frames, width, height, fps });

export const AVATARS: Avatar[] = [
  { id: "pip", name: "Pip", level: 1, sheet: sheet("avatar-pip", 4, 32, 32) },
  {
    id: "sunny",
    name: "Sunny",
    level: 1,
    sheet: sheet("avatar-sunny", 4, 32, 32)
  },
  {
    id: "coral",
    name: "Coral",
    level: 1,
    sheet: sheet("avatar-coral", 4, 32, 32)
  },
  {
    id: "frog-knight",
    name: "Frog Knight",
    level: 2,
    sheet: sheet("avatar-frog-knight", 6, 63, 68)
  },
  {
    id: "slime",
    name: "Slimey",
    level: 3,
    sheet: sheet("avatar-slime", 4, 118, 79)
  },
  {
    id: "wizard",
    name: "Wizard",
    level: 4,
    sheet: sheet("avatar-wizard", 6, 95, 133)
  },
  {
    id: "witch",
    name: "Flame Witch",
    level: 5,
    sheet: sheet("avatar-witch", 5, 55, 93)
  },
  {
    id: "mummy",
    name: "Mummy",
    level: 6,
    sheet: sheet("avatar-mummy", 6, 69, 83)
  },
  {
    id: "treant",
    name: "Treant",
    level: 7,
    sheet: sheet("avatar-treant", 4, 80, 84)
  }
];

export const TITLES: Title[] = [
  { id: "newcomer", name: "Newcomer", level: 1 },
  { id: "note-finder", name: "Note Finder", level: 2 },
  { id: "echo-hunter", name: "Echo Hunter", level: 3 },
  { id: "rhythm-keeper", name: "Rhythm Keeper", level: 4 },
  { id: "tempo-climber", name: "Tempo Climber", level: 5 },
  { id: "stage-star", name: "Stage Star", level: 6 },
  { id: "beatbound-legend", name: "beatBound Legend", level: 7 }
];

export function avatarFor(id: string | null | undefined): Avatar {
  return AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
}

export function titleFor(id: string | null | undefined): Title {
  return TITLES.find((title) => title.id === id) ?? TITLES[0];
}

/** Avatars and titles that a level-up from `from` to `to` unlocks. */
export function unlocksBetween(from: number, to: number) {
  const fresh = <T extends { level: number }>(items: T[]) =>
    items.filter((item) => item.level > from && item.level <= to);
  return { avatars: fresh(AVATARS), titles: fresh(TITLES) };
}

/** Level for an XP total (every 100 XP is a level, starting at 1). */
export function levelForXp(xp: number) {
  return 1 + Math.floor(xp / 100);
}
