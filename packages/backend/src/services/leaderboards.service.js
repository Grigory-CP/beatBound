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

// Students rank by XP (it only grows: 100 per first clear of a world), then
// by average best accuracy, then by name. total_score (the sum of each
// world's best battle score) is still returned for reports.
export async function getClassroomLeaderboard(user, classId) {
  await assertCanViewClassroom(user, classId);

  const rows = (await getRoster(classId))
    .map((student) => ({
      user_id: student.user_id,
      display_name: student.display_name,
      level: student.level ?? 1,
      xp: student.xp ?? 0,
      avatar: student.avatar,
      title: student.title,
      total_score: student.total_score ?? 0,
      average_accuracy: Number(student.average_accuracy ?? 0)
    }))
    .sort(
      (a, b) =>
        b.xp - a.xp ||
        b.average_accuracy - a.average_accuracy ||
        (a.display_name ?? "").localeCompare(b.display_name ?? "")
    );

  return rankSorted(
    rows,
    (a, b) => a.xp === b.xp && a.average_accuracy === b.average_accuracy
  ).map((row) => ({ ...row, is_me: row.user_id === user.id }));
}

// Classrooms rank by their students' average XP, then battles won. The
// numbers are worked out from the students on every read, so they are never
// stale (the stored classroom_reports.average_score was never updated after
// battles). Only class-level totals leave this function, no student data.
export async function getGlobalLeaderboard() {
  const { data, error } = await adminSupabase
    .from("classrooms")
    .select(
      "class_id, name, is_active, students!students_classroom_id_fkey(character:characters!characters_student_id_fkey(xp), report:student_reports!student_reports_student_id_fkey(battles_played, battles_won, average_accuracy))"
    )
    .eq("is_active", true);
  if (error) throw error;

  const rows = data
    .filter((classroom) => classroom.is_active === true)
    .map((classroom) => {
      const students = classroom.students ?? [];
      const played = students.filter(
        (student) => (student.report?.battles_played ?? 0) > 0
      );
      const sum = (list, pick) =>
        list.reduce((total, item) => total + Number(pick(item) ?? 0), 0);
      return {
        class_id: classroom.class_id,
        name: classroom.name,
        student_count: students.length,
        average_xp: students.length
          ? Math.round(sum(students, (s) => s.character?.xp) / students.length)
          : 0,
        average_accuracy: played.length
          ? Math.round(
              (sum(played, (s) => s.report?.average_accuracy) / played.length) *
                10
            ) / 10
          : 0,
        total_battles_won: sum(students, (s) => s.report?.battles_won)
      };
    })
    .sort(
      (a, b) =>
        b.average_xp - a.average_xp ||
        b.total_battles_won - a.total_battles_won ||
        a.name.localeCompare(b.name)
    )
    .slice(0, GLOBAL_LIMIT);

  return rankSorted(
    rows,
    (a, b) =>
      a.average_xp === b.average_xp &&
      a.total_battles_won === b.total_battles_won
  );
}
