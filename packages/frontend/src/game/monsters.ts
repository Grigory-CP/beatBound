import type { SpriteSheet } from "../components/Sprite";

// The monster of each world. Art: Gothicvania characters by Ansimuz (CC0),
// see docs/art-credits.md. Names fit the art and the world.

export interface Monster {
  name: string;
  sheet: SpriteSheet;
  /** On-screen height in CSS pixels (bosses are bigger). */
  height: number;
}

const sheet = (
  file: string,
  frames: number,
  width: number,
  height: number,
  fps = 7
): SpriteSheet => ({ src: `sprites/${file}.png`, frames, width, height, fps });

export const MONSTERS: Record<number, Monster> = {
  1: {
    name: "Off-Key Toad",
    sheet: sheet("monster-toad", 4, 80, 64, 5),
    height: 130
  },
  2: {
    name: "Off-Beat Werewolf",
    sheet: sheet("monster-werewolf", 5, 96, 76),
    height: 150
  },
  3: {
    name: "Echo Wraith",
    sheet: sheet("monster-ghost", 7, 64, 80),
    height: 210
  },
  4: {
    name: "Ruins Ogre",
    sheet: sheet("monster-ogre", 4, 144, 80, 5),
    height: 160
  },
  5: {
    name: "Tempo Skull",
    sheet: sheet("monster-skull", 8, 96, 112, 10),
    height: 160
  },
  6: {
    name: "Moonlight Demon",
    sheet: sheet("monster-demon", 6, 160, 144),
    height: 230
  }
};

export function monsterFor(levelNumber: number): Monster {
  return MONSTERS[levelNumber] ?? MONSTERS[1];
}

export const EFFECTS = {
  hit: sheet("fx-hit", 3, 31, 32, 14),
  death: sheet("fx-death", 8, 48, 48, 12)
};
