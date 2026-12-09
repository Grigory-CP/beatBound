import { adminSupabase } from "../db/supabase.js";
import { AppError } from "../errors.js";

const KNOWN_ERRORS = [
  ["level_not_found", 404],
  ["level_locked", 403],
  ["student_not_found", 404],
  ["battle_not_found", 404],
  ["battle_not_active", 409],
  ["invalid_turn", 400],
  ["invalid_action", 400]
];

function utcDay(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? null : date.toISOString().slice(0, 10);
}

// Minutes the student has played today (UTC day); 0 if they last played on
// an earlier day. Used by the daily limit and the student's settings page.
export function minutesPlayedToday(student, now = new Date()) {
  return utcDay(student?.last_played_at) === utcDay(now)
    ? (student?.minutes_played_today ?? 0)
    : 0;
}

export function playedMinutes(battle) {
  const started = new Date(battle?.started_at).valueOf();
  const ended = new Date(battle?.ended_at).valueOf();
  if (!Number.isFinite(started) || !Number.isFinite(ended) || ended < started) {
    return 1;
  }
  return Math.max(1, Math.min(60, Math.ceil((ended - started) / 60_000)));
}

async function enforceDailyTimeLimit(studentId) {
  const [
    { data: student, error: studentError },
    { data: settings, error: settingsError }
  ] = await Promise.all([
    adminSupabase
      .from("students")
      .select("minutes_played_today, last_played_at")
      .eq("user_id", studentId)
      .maybeSingle(),
    adminSupabase
      .from("game_settings")
      .select("daily_time_limit_min")
      .eq("student_id", studentId)
      .maybeSingle()
  ]);
  if (studentError) throw studentError;
  if (settingsError) throw settingsError;
  if (!student) throw new AppError(404, "student_not_found");

  const playedToday = minutesPlayedToday(student);
  if (
    settings?.daily_time_limit_min !== null &&
    settings?.daily_time_limit_min !== undefined &&
    playedToday >= settings.daily_time_limit_min
  ) {
    throw new AppError(
      403,
      "time_limit_reached",
      "Your daily practice time is complete"
    );
  }
}

async function recordPlayedTime(studentId, battle) {
  const { data: student, error: readError } = await adminSupabase
    .from("students")
    .select("minutes_played_today, last_played_at")
    .eq("user_id", studentId)
    .maybeSingle();
  if (readError || !student) {
    console.error(readError ?? new Error("student_not_found"));
    return;
  }

  const existing =
    utcDay(student.last_played_at) === utcDay(battle.ended_at)
      ? student.minutes_played_today
      : 0;
  const { error } = await adminSupabase
    .from("students")
    .update({
      minutes_played_today: existing + playedMinutes(battle),
      last_played_at: battle.ended_at
    })
    .eq("user_id", studentId);
  if (error) console.error(error);
}

async function callBattleRpc(name, params) {
  const { data, error } = await adminSupabase.rpc(name, params);
  if (error) {
    const known = KNOWN_ERRORS.find(([code]) => error.message.includes(code));
    if (known) throw new AppError(known[1], known[0]);
    console.error(error);
    throw new AppError(500, "battle_failed");
  }
  return data;
}

export async function startBattle(studentId, levelNumber) {
  await enforceDailyTimeLimit(studentId);
  return callBattleRpc("start_battle", {
    p_student_id: studentId,
    p_level_number: levelNumber
  });
}

export async function submitTurn(studentId, battleId, score, accuracy) {
  const result = await callBattleRpc("submit_battle_turn", {
    p_student_id: studentId,
    p_battle_id: battleId,
    p_score: score,
    p_accuracy: accuracy
  });
  if (result?.battle?.status === "COMPLETED") {
    await recordPlayedTime(studentId, result.battle);
  }
  return result;
}

export function setBattleStatus(studentId, battleId, action) {
  return callBattleRpc("set_battle_status", {
    p_student_id: studentId,
    p_battle_id: battleId,
    p_action: action
  });
}
