import { adminSupabase } from "../db/supabase.js";
import { AppError } from "../errors.js";
import { getStudentReport } from "./reports.service.js";

export const INVALID_CODE_MESSAGE = "That parent link code isn't valid";

const SETTINGS_SELECT =
  "student_id, random_rewards_enabled, daily_time_limit_min, updated_at";

export async function linkChild(parentId, code) {
  const { data: studentId, error } = await adminSupabase.rpc(
    "link_parent_to_student",
    { p_parent_id: parentId, p_code: code }
  );
  if (error) {
    if (error.message.includes("invalid_code")) {
      throw new AppError(404, "invalid_code", INVALID_CODE_MESSAGE);
    }
    console.error(error);
    throw new AppError(500, "server_error", "Something went wrong");
  }

  const { data: student, error: studentError } = await adminSupabase
    .from("students")
    .select("user_id, user:users!students_user_id_fkey(display_name)")
    .eq("user_id", studentId)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student) throw new AppError(404, "invalid_code", INVALID_CODE_MESSAGE);

  return { user_id: student.user_id, display_name: student.user?.display_name };
}

export async function listChildren(parentId) {
  const { data, error } = await adminSupabase
    .from("parent_students")
    .select(
      "student:students(user_id, user:users!students_user_id_fkey(display_name), character:characters!characters_student_id_fkey(level, xp))"
    )
    .eq("parent_id", parentId);
  if (error) throw error;

  return data
    .filter((row) => row.student)
    .map(({ student }) => ({
      user_id: student.user_id,
      display_name: student.user?.display_name,
      level: student.character?.level,
      xp: student.character?.xp
    }))
    .sort((a, b) => (a.display_name ?? "").localeCompare(b.display_name ?? ""));
}

// Removes this parent's link to the student. 404 student_not_found when the
// parent isn't linked to them, the same as the other per-child endpoints.
// When no parent is left, the parent controls go back to their defaults
// (no daily limit, no random rewards), since nobody could change them any more
// (decided Dec 9, 2026). The child's progress is never touched.
export async function unlinkChild(parentId, studentId) {
  const { data, error } = await adminSupabase
    .from("parent_students")
    .delete()
    .eq("parent_id", parentId)
    .eq("student_id", studentId)
    .select("student_id");
  if (error) throw error;
  if (!data?.length) throw new AppError(404, "student_not_found");

  const { count, error: countError } = await adminSupabase
    .from("parent_students")
    .select("parent_id", { count: "exact", head: true })
    .eq("student_id", studentId);
  if (countError) throw countError;

  const settingsReset = count === 0;
  if (settingsReset) {
    const { error: resetError } = await adminSupabase
      .from("game_settings")
      .update({ daily_time_limit_min: null, random_rewards_enabled: false })
      .eq("student_id", studentId);
    if (resetError) throw resetError;
  }
  return { student_id: studentId, settings_reset: settingsReset };
}

// 404 student_not_found unless this parent is linked to the student, so a
// parent can't tell an unlinked student from one that doesn't exist.
async function getLinkedChild(parentId, studentId) {
  const { data, error } = await adminSupabase
    .from("parent_students")
    .select(
      "student_id, student:students(user:users!students_user_id_fkey(display_name))"
    )
    .eq("parent_id", parentId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, "student_not_found");
  return {
    user_id: data.student_id,
    display_name: data.student?.user?.display_name
  };
}

export async function getChildReport(parentId, studentId) {
  const student = await getLinkedChild(parentId, studentId);
  const report = await getStudentReport(studentId);
  return { student, ...report };
}

export async function getChildSettings(parentId, studentId) {
  await getLinkedChild(parentId, studentId);

  const { data, error } = await adminSupabase
    .from("game_settings")
    .select(SETTINGS_SELECT)
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw error;

  // Every student gets a row at sign-up or link time; these are the column
  // defaults in case one is missing.
  return (
    data ?? {
      student_id: studentId,
      random_rewards_enabled: false,
      daily_time_limit_min: null,
      updated_at: null
    }
  );
}

export async function updateChildSettings(parentId, studentId, fields) {
  await getLinkedChild(parentId, studentId);

  const { data, error } = await adminSupabase
    .from("game_settings")
    .upsert({ student_id: studentId, ...fields }, { onConflict: "student_id" })
    .select(SETTINGS_SELECT)
    .single();
  if (error) throw error;
  return data;
}
