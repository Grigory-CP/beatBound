import { adminSupabase } from "../db/supabase.js";
import { characterLook } from "./characters.service.js";
import { AppError } from "../errors.js";

export async function createClassroom(teacherId, name) {
  const { data, error } = await adminSupabase.rpc("create_classroom", {
    p_teacher_id: teacherId,
    p_name: name
  });
  if (error) {
    console.error(error);
    throw new AppError(500, "server_error", "Something went wrong");
  }
  return data[0];
}

export async function getRoster(classId) {
  const { data, error } = await adminSupabase
    .from("students")
    .select(
      "user_id, username, user:users!students_user_id_fkey(display_name), character:characters!characters_student_id_fkey(*), report:student_reports!student_reports_student_id_fkey(total_score, battles_played, battles_won, average_accuracy)"
    )
    .eq("classroom_id", classId);
  if (error) throw error;

  return data
    .map((student) => ({
      user_id: student.user_id,
      username: student.username,
      display_name: student.user?.display_name,
      level: student.character?.level,
      xp: student.character?.xp,
      ...characterLook(student.character),
      total_score: student.report?.total_score,
      battles_played: student.report?.battles_played,
      battles_won: student.report?.battles_won,
      average_accuracy: student.report?.average_accuracy
    }))
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
}

// Archived classrooms are deleted 30 days after archiving (migration
// 20261209000500). There is no scheduler: the backend runs the purge before
// it shows classrooms to a teacher or a student. A failed purge is logged and
// never blocks the page; the next request tries again.
export const DAYS_BEFORE_DELETE = 30;

export async function purgeExpiredClassrooms() {
  try {
    const { error } = await adminSupabase.rpc("purge_expired_classrooms");
    if (error) console.error(error);
  } catch (err) {
    console.error(err);
  }
}

// A teacher deletes one of their archived classrooms for good. Students stay
// (their classroom becomes null; XP, character and reports are kept) and can
// join a new classroom with a code. 409 class_active while it is still active,
// so deleting always takes two steps: archive, then delete.
export async function deleteClassroom(teacherId, classId) {
  const { data: classroom, error } = await adminSupabase
    .from("classrooms")
    .select("class_id, is_active")
    .eq("class_id", classId)
    .eq("teacher_id", teacherId)
    .maybeSingle();
  if (error) throw error;
  if (!classroom) throw new AppError(404, "classroom_not_found");
  if (classroom.is_active) {
    throw new AppError(
      409,
      "class_active",
      "Archive the class before deleting it"
    );
  }

  const { error: deleteError } = await adminSupabase
    .from("classrooms")
    .delete()
    .eq("class_id", classId)
    .eq("teacher_id", teacherId);
  if (deleteError) throw deleteError;
  return { class_id: classId, deleted: true };
}

// The student's classroom. After their classroom was deleted, every classroom
// field is null (is_active false) and only the parent link code is set.
export async function getStudentClassroom(studentId) {
  await purgeExpiredClassrooms();

  const { data: student, error: studentError } = await adminSupabase
    .from("students")
    .select("classroom_id, parent_link_code")
    .eq("user_id", studentId)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student) throw new AppError(404, "classroom_not_found");

  const noClassroom = {
    class_id: null,
    name: null,
    teacher_name: null,
    is_active: false,
    archived_at: null,
    parent_link_code: student.parent_link_code
  };
  if (student.classroom_id == null) return noClassroom;

  const { data: classroom, error: classroomError } = await adminSupabase
    .from("classrooms")
    .select("class_id, name, teacher_id, is_active, archived_at")
    .eq("class_id", student.classroom_id)
    .maybeSingle();
  if (classroomError) throw classroomError;
  if (!classroom) return noClassroom;

  const { data: teacher, error: teacherError } = await adminSupabase
    .from("users")
    .select("display_name")
    .eq("user_id", classroom.teacher_id)
    .maybeSingle();
  if (teacherError) throw teacherError;
  if (!teacher) throw new AppError(404, "classroom_not_found");

  return {
    class_id: classroom.class_id,
    name: classroom.name,
    teacher_name: teacher.display_name,
    is_active: classroom.is_active,
    archived_at: classroom.archived_at ?? null,
    parent_link_code: student.parent_link_code
  };
}

export const INVALID_CLASS_CODE_MESSAGE = "That class code doesn't exist";

// A student whose class was archived joins a new class with its code. Their
// progress (character, XP, reports) moves with them; the old class's data is
// left alone. While their class is still active they can't switch, so a
// teacher's roster only changes when the teacher archives the class.
export async function joinClassroom(studentId, classCode) {
  const { data: student, error: studentError } = await adminSupabase
    .from("students")
    .select(
      "classroom_id, classroom:classrooms!students_classroom_id_fkey(is_active)"
    )
    .eq("user_id", studentId)
    .maybeSingle();
  if (studentError) throw studentError;
  if (!student) throw new AppError(404, "classroom_not_found");
  if (student.classroom?.is_active) {
    throw new AppError(
      409,
      "class_still_active",
      "You can join a new class once your teacher ends this one"
    );
  }

  const { data: classroom, error: classroomError } = await adminSupabase
    .from("classrooms")
    .select("class_id")
    .eq("class_code", classCode)
    .eq("is_active", true)
    .maybeSingle();
  if (classroomError) throw classroomError;
  if (!classroom) {
    throw new AppError(404, "invalid_class_code", INVALID_CLASS_CODE_MESSAGE);
  }

  const { error: updateError } = await adminSupabase
    .from("students")
    .update({ classroom_id: classroom.class_id })
    .eq("user_id", studentId);
  if (updateError) throw updateError;

  return getStudentClassroom(studentId);
}
