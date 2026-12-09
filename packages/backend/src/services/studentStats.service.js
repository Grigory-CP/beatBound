import { adminSupabase } from "../db/supabase.js";
import { playedMinutes } from "./battles.service.js";

// Teacher-facing stats for each student in a roster (Dec 9, 2026):
// current world, worlds cleared, last played, practice minutes in the last
// 7 days, pitch vs rhythm accuracy, and a needs-help flag.

// Stuck on the current world after this many tries without clearing it
// (the same rule as "struggling" levels in reports.service.js).
export const NEEDS_HELP_ATTEMPTS = 3;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const average = (values) =>
  values.length
    ? Math.round(
        (values.reduce((total, value) => total + Number(value), 0) /
          values.length) *
          10
      ) / 10
    : null;

const latest = (dates) =>
  dates
    .filter(Boolean)
    .map((date) => new Date(date))
    .filter((date) => !Number.isNaN(date.valueOf()))
    .sort((a, b) => b - a)[0]
    ?.toISOString() ?? null;

/**
 * Pure: the stats for one student.
 * - progress: their level_progress rows ({ best_accuracy, attempts, completed,
 *   last_played_at, challenge: { level_number, type } })
 * - worlds: every challenge ({ level_number, title, type }), any order
 * - battles: their battles started in the last 7 days ({ started_at, ended_at })
 */
export function studentStats({
  progress = [],
  worlds = [],
  battles = [],
  lastPlayedAt = null
}) {
  const byLevel = new Map(
    progress
      .filter((row) => row.challenge)
      .map((row) => [row.challenge.level_number, row])
  );
  const ordered = [...worlds].sort((a, b) => a.level_number - b.level_number);
  const current = ordered.find(
    (world) => !byLevel.get(world.level_number)?.completed
  );
  const currentProgress = current ? byLevel.get(current.level_number) : null;
  const accuracyFor = (type) =>
    average(
      progress
        .filter((row) => row.challenge?.type === type && row.attempts > 0)
        .map((row) => row.best_accuracy ?? 0)
    );

  return {
    current_world: current
      ? { level_number: current.level_number, title: current.title }
      : null,
    worlds_cleared: ordered.filter(
      (world) => byLevel.get(world.level_number)?.completed
    ).length,
    last_played_at: latest([
      lastPlayedAt,
      ...progress.map((row) => row.last_played_at),
      ...battles.map((battle) => battle.started_at)
    ]),
    minutes_this_week: battles
      .filter((battle) => battle.ended_at)
      .reduce((total, battle) => total + playedMinutes(battle), 0),
    pitch_accuracy: accuracyFor("PITCH"),
    rhythm_accuracy: accuracyFor("RHYTHM"),
    current_world_attempts: currentProgress?.attempts ?? 0,
    needs_help: (currentProgress?.attempts ?? 0) >= NEEDS_HELP_ATTEMPTS
  };
}

/** Adds studentStats to every student of a roster (from getRoster). */
export async function addStudentStats(roster, now = new Date()) {
  if (!roster.length) return roster;
  const ids = roster.map((student) => student.user_id);
  const weekAgo = new Date(now.valueOf() - WEEK_MS).toISOString();

  const [studentsResult, worldsResult, battlesResult] = await Promise.all([
    adminSupabase
      .from("students")
      .select(
        "user_id, last_played_at, report:student_reports!student_reports_student_id_fkey(progress:level_progress(best_accuracy, attempts, completed, last_played_at, challenge:challenges(level_number, type)))"
      )
      .in("user_id", ids),
    adminSupabase.from("challenges").select("level_number, title, type"),
    adminSupabase
      .from("battles")
      .select("started_at, ended_at, character:characters!inner(student_id)")
      .in("character.student_id", ids)
      .gte("started_at", weekAgo)
  ]);
  for (const result of [studentsResult, worldsResult, battlesResult]) {
    if (result.error) throw result.error;
  }

  const rows = new Map(
    (studentsResult.data ?? []).map((row) => [row.user_id, row])
  );
  const battlesByStudent = new Map();
  for (const battle of battlesResult.data ?? []) {
    const id = battle.character?.student_id;
    if (!id) continue;
    battlesByStudent.set(id, [...(battlesByStudent.get(id) ?? []), battle]);
  }

  return roster.map((student) => {
    const row = rows.get(student.user_id);
    return {
      ...student,
      ...studentStats({
        progress: row?.report?.progress ?? [],
        worlds: worldsResult.data ?? [],
        battles: battlesByStudent.get(student.user_id) ?? [],
        lastPlayedAt: row?.last_played_at ?? null
      })
    };
  });
}
