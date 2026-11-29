import { adminSupabase } from "../db/supabase.js";
import { AppError } from "../errors.js";
import { getRoster } from "./classrooms.service.js";

// A level counts as "struggling" once a student has tried it this many times
// without completing it (US-06).
const STRUGGLING_ATTEMPTS = 3;

// The student's report totals plus per-level progress, sorted by level number.
// Callers must check that the viewer may see this student first.
export async function getStudentReport(studentId) {
  const { data: report, error: reportError } = await adminSupabase
    .from("student_reports")
    .select(
      "report_id, total_score, battles_played, battles_won, average_accuracy"
    )
    .eq("student_id", studentId)
    .maybeSingle();
  if (reportError) throw reportError;
  if (!report) throw new AppError(404, "student_not_found");

  const { data: progress, error: progressError } = await adminSupabase
    .from("level_progress")
    .select(
      "best_score, best_accuracy, attempts, completed, last_played_at, challenge:challenges(level_number, title, type)"
    )
    .eq("student_report_id", report.report_id);
  if (progressError) throw progressError;

  const levels = progress
    .map((row) => ({
      level_number: row.challenge?.level_number,
      title: row.challenge?.title,
      type: row.challenge?.type,
      best_score: row.best_score,
      best_accuracy: row.best_accuracy,
      attempts: row.attempts,
      completed: row.completed,
      last_played_at: row.last_played_at
    }))
    .sort((a, b) => a.level_number - b.level_number);

  return {
    report: {
      total_score: report.total_score,
      battles_played: report.battles_played,
      battles_won: report.battles_won,
      average_accuracy: report.average_accuracy
    },
    levels,
    struggling: levels.filter(
      (level) => !level.completed && level.attempts >= STRUGGLING_ATTEMPTS
    )
  };
}

export async function getMyReport(studentId) {
  return getStudentReport(studentId);
}

export async function getStudentReportForTeacher(teacherId, studentId) {
  const { data: student, error } = await adminSupabase
    .from("students")
    .select(
      "user_id, user:users!students_user_id_fkey(display_name), classroom:classrooms(teacher_id)"
    )
    .eq("user_id", studentId)
    .maybeSingle();
  if (error) throw error;
  // Same 404 for "no such student" and "another teacher's student",
  // so student ids can't be probed.
  if (!student || student.classroom?.teacher_id !== teacherId) {
    throw new AppError(404, "student_not_found");
  }

  const report = await getStudentReport(studentId);
  return {
    student: {
      user_id: student.user_id,
      display_name: student.user?.display_name
    },
    ...report
  };
}

export async function getClassroomReport(teacherId, classId) {
  const { data: classroom, error: classroomError } = await adminSupabase
    .from("classrooms")
    .select("class_id, name, teacher_id")
    .eq("class_id", classId)
    .maybeSingle();
  if (classroomError) throw classroomError;
  if (!classroom || classroom.teacher_id !== teacherId) {
    throw new AppError(404, "classroom_not_found");
  }

  const { data: report, error: reportError } = await adminSupabase
    .from("classroom_reports")
    .select("average_score, average_accuracy, total_battles_won, updated_at")
    .eq("classroom_id", classId)
    .maybeSingle();
  if (reportError) throw reportError;

  const students = await getRoster(classId);
  return {
    classroom: { class_id: classroom.class_id, name: classroom.name },
    report: report ?? {
      average_score: 0,
      average_accuracy: 0,
      total_battles_won: 0,
      updated_at: null
    },
    student_count: students.length,
    students
  };
}
