import { adminSupabase } from "../db/supabase.js";
import { AppError } from "../errors.js";
import { getRoster } from "./classrooms.service.js";

const GLOBAL_LIMIT = 20;

// Competition ranking ("1, 2, 2, 4") over rows that are already sorted.
// Ranks are computed on every read and never stored.
export function rankSorted(sortedRows, isTie) {
  const ranked = [];
  sortedRows.forEach((row, i) => {
    // Read the previous rank from `ranked`, not `sortedRows`: the input rows
    // have no rank, and copying from the ranked row keeps 3+ way ties right.
    const rank =
      i > 0 && isTie(sortedRows[i - 1], row) ? ranked[i - 1].rank : i + 1;
    ranked.push({ rank, ...row });
  });
  return ranked;
}

async function assertCanViewClassroom(user, classId) {
  if (user.role === "TEACHER") {
    const { data: classroom, error } = await adminSupabase
      .from("classrooms")
      .select("teacher_id")
      .eq("class_id", classId)
      .maybeSingle();
    if (error) throw error;
    if (classroom?.teacher_id === user.id) return;
  } else if (user.role === "STUDENT") {
    const { data: student, error } = await adminSupabase
      .from("students")
      .select("classroom_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw error;
    if (student && Number(student.classroom_id) === classId) return;
  }
  throw new AppError(404, "classroom_not_found");
}

export async function getClassroomLeaderboard(user, classId) {
  await assertCanViewClassroom(user, classId);

  const rows = (await getRoster(classId))
    .map((student) => ({
      user_id: student.user_id,
      display_name: student.display_name,
      level: student.level ?? 1,
      avatar: student.avatar,
      title: student.title,
      total_score: student.total_score ?? 0,
      average_accuracy: Number(student.average_accuracy ?? 0)
    }))
    .sort(
      (a, b) =>
        b.total_score - a.total_score ||
        b.average_accuracy - a.average_accuracy ||
        (a.display_name ?? "").localeCompare(b.display_name ?? "")
    );

  return rankSorted(
    rows,
    (a, b) =>
      a.total_score === b.total_score &&
      a.average_accuracy === b.average_accuracy
  ).map((row) => ({ ...row, is_me: row.user_id === user.id }));
}

export async function getGlobalLeaderboard() {
  const { data, error } = await adminSupabase
    .from("classroom_reports")
    .select(
      "classroom_id, average_score, average_accuracy, total_battles_won, classroom:classrooms!inner(name, is_active)"
    )
    .eq("classroom.is_active", true)
    .order("average_score", { ascending: false })
    .order("total_battles_won", { ascending: false })
    .limit(GLOBAL_LIMIT);
  if (error) throw error;

  // The query already filters and sorts; doing it again here keeps the result
  // correct if the embedded filter is ever dropped, and breaks ties by name.
  const rows = data
    .filter((row) => row.classroom?.is_active === true)
    .map((row) => ({
      class_id: row.classroom_id,
      name: row.classroom.name,
      average_score: Number(row.average_score),
      average_accuracy: Number(row.average_accuracy),
      total_battles_won: row.total_battles_won
    }))
    .sort(
      (a, b) =>
        b.average_score - a.average_score ||
        b.total_battles_won - a.total_battles_won ||
        a.name.localeCompare(b.name)
    )
    .slice(0, GLOBAL_LIMIT);

  return rankSorted(
    rows,
    (a, b) =>
      a.average_score === b.average_score &&
      a.total_battles_won === b.total_battles_won
  );
}
