import { adminSupabase } from "../db/supabase.js";
import { AppError } from "../errors.js";

// XP unlocks (US-03). Levels come from XP (1 + floor(XP / 100)); each level
// unlocks avatars and leaderboard titles. This list is the source of truth
// for what a student may pick; the frontend's copy (game/cosmetics.ts) adds
// the art and display names.
export const AVATARS = [
  { id: "pip", level: 1 },
  { id: "sunny", level: 1 },
  { id: "coral", level: 1 },
  { id: "frog-knight", level: 2 },
  { id: "slime", level: 3 },
  { id: "wizard", level: 4 },
  { id: "witch", level: 5 },
  { id: "mummy", level: 6 },
  { id: "treant", level: 7 }
];

export const TITLES = [
  { id: "newcomer", level: 1 },
  { id: "note-finder", level: 2 },
  { id: "echo-hunter", level: 3 },
  { id: "rhythm-keeper", level: 4 },
  { id: "tempo-climber", level: 5 },
  { id: "stage-star", level: 6 },
  { id: "beatbound-legend", level: 7 }
];

export const DEFAULT_AVATAR = "pip";
export const DEFAULT_TITLE = "newcomer";

const unlockedAt = (list, id) => list.find((item) => item.id === id)?.level;

/** A character row's look, with defaults if the columns are missing. */
export function characterLook(character) {
  return {
    avatar: character?.avatar ?? DEFAULT_AVATAR,
    title: character?.title ?? DEFAULT_TITLE
  };
}

export async function getCharacter(studentId) {
  const { data, error } = await adminSupabase
    .from("characters")
    .select("*")
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, "student_not_found");
  return { level: data.level, xp: data.xp, ...characterLook(data) };
}

/** Change the avatar and/or title; each must be unlocked at the level. */
export async function updateCharacter(studentId, changes) {
  const character = await getCharacter(studentId);
  const fields = {};
  for (const [key, list] of [
    ["avatar", AVATARS],
    ["title", TITLES]
  ]) {
    if (!(key in changes)) continue;
    const level = unlockedAt(list, changes[key]);
    if (level === undefined) {
      throw new AppError(400, "invalid_fields", `Unknown ${key}`);
    }
    if (level > character.level) {
      throw new AppError(403, "locked", `Reach level ${level} to use this`);
    }
    fields[key] = changes[key];
  }
  if (Object.keys(fields).length === 0) {
    throw new AppError(400, "invalid_fields", "No changes to save");
  }

  const { error } = await adminSupabase
    .from("characters")
    .update(fields)
    .eq("student_id", studentId);
  if (error) throw error;
  return { ...character, ...fields };
}
