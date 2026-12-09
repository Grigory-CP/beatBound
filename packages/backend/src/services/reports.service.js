import { adminSupabase } from "../db/supabase.js";
import { AppError } from "../errors.js";
import { getRoster } from "./classrooms.service.js";
import { addStudentStats } from "./studentStats.service.js";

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
      "user_id, user:users!students_user_id_fkey(display_name), character:characters!characters_student_id_fkey(level, xp), classroom:classrooms(teacher_id)"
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
      display_name: student.user?.display_name,
      level: student.character?.level ?? 1,
      xp: student.character?.xp ?? 0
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

  // Class totals come from the students themselves on every read (the stored
  // classroom_reports averages were never updated after battles).
  const students = await addStudentStats(await getRoster(classId));
  const played = students.filter(
    (student) => (student.battles_played ?? 0) > 0
  );
  const average = (list, pick) =>
    list.length
      ? list.reduce((total, item) => total + Number(pick(item) ?? 0), 0) /
        list.length
      : 0;
  return {
    classroom: { class_id: classroom.class_id, name: classroom.name },
    report: {
      average_score:
        Math.round(average(students, (s) => s.total_score) * 100) / 100,
      average_xp: Math.round(average(students, (s) => s.xp)),
      average_accuracy:
        Math.round(average(played, (s) => s.average_accuracy) * 100) / 100,
      total_battles_won: students.reduce(
        (total, s) => total + Number(s.battles_won ?? 0),
        0
      ),
      updated_at: null
    },
    student_count: students.length,
    students
  };
}

export function summarizeChallengeStats(studentReports) {
  const grouped = new Map();
  for (const student of studentReports) {
    for (const level of student.levels) {
      const current = grouped.get(level.level_number) ?? {
        level_number: level.level_number,
        title: level.title,
        type: level.type,
        attempts: 0,
        students_attempted: 0,
        passes: 0,
        accuracy_total: 0
      };
      current.attempts += level.attempts;
      current.students_attempted += 1;
      current.passes += level.completed ? 1 : 0;
      current.accuracy_total += Number(level.best_accuracy);
      grouped.set(level.level_number, current);
    }
  }

  return [...grouped.values()]
    .map((level) => ({
      level_number: level.level_number,
      title: level.title,
      type: level.type,
      attempts: level.attempts,
      students_attempted: level.students_attempted,
      pass_rate: Math.round((level.passes / level.students_attempted) * 100),
      average_best_accuracy:
        Math.round((level.accuracy_total / level.students_attempted) * 100) /
        100
    }))
    .sort(
      (left, right) =>
        left.pass_rate - right.pass_rate ||
        left.average_best_accuracy - right.average_best_accuracy ||
        right.attempts - left.attempts ||
        left.level_number - right.level_number
    );
}

export async function getClassroomChallengeStats(teacherId, classId) {
  const classroom = await getClassroomReport(teacherId, classId);
  const reports = await Promise.all(
    classroom.students.map((student) => getStudentReport(student.user_id))
  );
  return {
    classroom: classroom.classroom,
    challenges: summarizeChallengeStats(reports)
  };
}
