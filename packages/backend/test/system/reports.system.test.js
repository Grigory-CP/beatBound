import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app.js";
import { adminSupabase } from "../../src/db/supabase.js";
import {
  fakeQuery,
  PARENT,
  resetFakeSupabase,
  STUDENT,
  TEACHER
} from "../helpers/fakeSupabase.js";

// System tests for progress reports (US-06, US-07): real HTTP request →
// Express app → requireAuth → requireRole → id validation → reports service.
// Only the Supabase client (src/db/supabase.js) is a test double.
vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

const asUser = (user) => `bb_access=${user.token}`;
const KAI_ID = "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b";

// Routes adminSupabase.from(table) to the given fake queries; "users" keeps the
// default lookup that requireAuth needs.
function useTables(tables) {
  const fallback = adminSupabase.from.getMockImplementation();
  adminSupabase.from.mockImplementation((table) =>
    table in tables ? tables[table] : fallback(table)
  );
}

const REPORT_ROW = {
  report_id: 11,
  total_score: 1450,
  battles_played: 6,
  battles_won: 4,
  average_accuracy: 76.5
};
const REPORT = {
  total_score: 1450,
  battles_played: 6,
  battles_won: 4,
  average_accuracy: 76.5
};

// Returned out of order on purpose: the report sorts by level number.
const PROGRESS_ROWS = [
  {
    best_score: 120,
    best_accuracy: 55,
    attempts: 2,
    completed: false,
    last_played_at: "2026-11-20T10:00:00Z",
    challenge: { level_number: 4, title: "Rhythm Rumble", type: "RHYTHM" }
  },
  {
    best_score: 300,
    best_accuracy: 91,
    attempts: 5,
    completed: true,
    last_played_at: "2026-11-18T10:00:00Z",
    challenge: { level_number: 1, title: "First Notes", type: "PITCH" }
  },
  {
    best_score: 90,
    best_accuracy: 48,
    attempts: 3,
    completed: false,
    last_played_at: "2026-11-21T10:00:00Z",
    challenge: { level_number: 3, title: "High Hopes", type: "PITCH" }
  },
  {
    best_score: 210,
    best_accuracy: 72,
    attempts: 4,
    completed: true,
    last_played_at: "2026-11-19T10:00:00Z",
    challenge: { level_number: 2, title: "Steady Beat", type: "RHYTHM" }
  }
];
const LEVEL_1 = {
  level_number: 1,
  title: "First Notes",
  type: "PITCH",
  best_score: 300,
  best_accuracy: 91,
  attempts: 5,
  completed: true,
  last_played_at: "2026-11-18T10:00:00Z"
};
const LEVEL_3 = {
  level_number: 3,
  title: "High Hopes",
  type: "PITCH",
  best_score: 90,
  best_accuracy: 48,
  attempts: 3,
  completed: false,
  last_played_at: "2026-11-21T10:00:00Z"
};

function reportTables(reportRow = REPORT_ROW, progressRows = PROGRESS_ROWS) {
  const reports = fakeQuery({ data: reportRow, error: null });
  const progress = fakeQuery({ data: progressRows, error: null });
  return { reports, progress };
}

describe("progress reports", () => {
  beforeEach(() => {
    resetFakeSupabase();
  });

  describe("GET /api/reports/me", () => {
    it("returns the student's totals, levels sorted by number, and struggling levels", async () => {
      const { reports, progress } = reportTables();
      useTables({ student_reports: reports, level_progress: progress });

      const res = await request(app)
        .get("/api/reports/me")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(200);
      expect(res.body.report).toEqual(REPORT);
      expect(res.body.levels.map((l) => l.level_number)).toEqual([1, 2, 3, 4]);
      expect(res.body.levels[0]).toEqual(LEVEL_1);
      // Level 3: 3 attempts, not completed → struggling. Level 4 has only 2
      // attempts and level 2 is completed despite 4 attempts.
      expect(res.body.struggling).toEqual([LEVEL_3]);
      expect(reports.eq).toHaveBeenCalledWith("student_id", STUDENT.id);
      expect(progress.eq).toHaveBeenCalledWith("student_report_id", 11);
    });

    it("returns empty levels and struggling lists for a student with no progress", async () => {
      const { reports, progress } = reportTables(REPORT_ROW, []);
      useTables({ student_reports: reports, level_progress: progress });

      const res = await request(app)
        .get("/api/reports/me")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ report: REPORT, levels: [], struggling: [] });
    });

    it("returns 404 student_not_found when the student has no report", async () => {
      const { reports, progress } = reportTables(null);
      useTables({ student_reports: reports, level_progress: progress });

      const res = await request(app)
        .get("/api/reports/me")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "student_not_found" });
      expect(progress.eq).not.toHaveBeenCalled();
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app).get("/api/reports/me");

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ error: "unauthorized" });
    });

    it("returns 403 forbidden for a teacher", async () => {
      const res = await request(app)
        .get("/api/reports/me")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
    });
  });

  describe("GET /api/reports/students/:id", () => {
    function studentRow(teacherId) {
      return {
        user_id: KAI_ID,
        user: { display_name: "Kai" },
        character: { level: 3, xp: 250 },
        classroom: { teacher_id: teacherId }
      };
    }

    it("returns the report of a student in the teacher's classroom", async () => {
      const students = fakeQuery({ data: studentRow(TEACHER.id), error: null });
      const { reports, progress } = reportTables();
      useTables({
        students,
        student_reports: reports,
        level_progress: progress
      });

      const res = await request(app)
        .get(`/api/reports/students/${KAI_ID}`)
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body.student).toEqual({
        user_id: KAI_ID,
        display_name: "Kai",
        level: 3,
        xp: 250
      });
      expect(res.body.report).toEqual(REPORT);
      expect(res.body.levels).toHaveLength(4);
      expect(res.body.struggling).toEqual([LEVEL_3]);
      expect(students.eq).toHaveBeenCalledWith("user_id", KAI_ID);
      expect(reports.eq).toHaveBeenCalledWith("student_id", KAI_ID);
    });

    it.each([
      ["another teacher's student", studentRow("teacher-other")],
      ["a student that doesn't exist", null]
    ])("returns the same 404 student_not_found for %s", async (_label, row) => {
      const students = fakeQuery({ data: row, error: null });
      const { reports, progress } = reportTables();
      useTables({
        students,
        student_reports: reports,
        level_progress: progress
      });

      const res = await request(app)
        .get(`/api/reports/students/${KAI_ID}`)
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: "student_not_found",
        message: "student_not_found"
      });
      expect(reports.eq).not.toHaveBeenCalled();
    });

    it("returns 404 student_not_found when an owned student has no report", async () => {
      const students = fakeQuery({ data: studentRow(TEACHER.id), error: null });
      const { reports, progress } = reportTables(null);
      useTables({
        students,
        student_reports: reports,
        level_progress: progress
      });

      const res = await request(app)
        .get(`/api/reports/students/${KAI_ID}`)
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "student_not_found" });
    });

    it.each(["123", "abc", "3f2b8c1e-5d4a-4e6f-9a7b"])(
      "returns 400 invalid_id for %s without querying",
      async (id) => {
        const res = await request(app)
          .get(`/api/reports/students/${id}`)
          .set("Cookie", asUser(TEACHER));

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ error: "invalid_id" });
        expect(adminSupabase.from).not.toHaveBeenCalledWith("students");
      }
    );

    it("returns 403 forbidden for a student", async () => {
      const res = await request(app)
        .get(`/api/reports/students/${KAI_ID}`)
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app).get(`/api/reports/students/${KAI_ID}`);

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/reports/classrooms/:id", () => {
    const CLASSROOM_ROW = {
      class_id: 7,
      name: "Room 101",
      teacher_id: TEACHER.id
    };
    // Worked out from ROSTER_ROWS: (900 + 725) / 2, (240 + 130) / 2,
    // (80 + 68.5) / 2 and 4 + 2.
    const CLASS_REPORT = {
      average_score: 812.5,
      average_xp: 185,
      average_accuracy: 74.25,
      total_battles_won: 6,
      updated_at: null
    };
    const ROSTER_ROWS = [
      {
        user_id: KAI_ID,
        username: "kai_k",
        user: { display_name: "Kai" },
        character: { level: 3, xp: 240 },
        report: {
          total_score: 900,
          battles_played: 5,
          battles_won: 4,
          average_accuracy: 80
        }
      },
      {
        user_id: STUDENT.id,
        username: "nova_n",
        user: { display_name: "Nova" },
        character: { level: 2, xp: 130 },
        report: {
          total_score: 725,
          battles_played: 4,
          battles_won: 2,
          average_accuracy: 68.5
        }
      }
    ];

    function classroomTables({
      classroom = CLASSROOM_ROW,
      roster = ROSTER_ROWS
    } = {}) {
      const tables = {
        classrooms: fakeQuery({ data: classroom, error: null }),
        students: fakeQuery({ data: roster, error: null }),
        challenges: fakeQuery({ data: WORLDS, error: null }),
        battles: fakeQuery({ data: [], error: null })
      };
      useTables(tables);
      return tables;
    }

    const WORLDS = [
      { level_number: 1, title: "Warm-Up Meadow", type: "PITCH" },
      { level_number: 2, title: "Note Forest", type: "RHYTHM" }
    ];

    it("adds each student's current world, last played, week minutes, pitch/rhythm accuracy and needs-help flag", async () => {
      const kaiStats = {
        user_id: KAI_ID,
        last_played_at: "2026-12-08T09:00:00Z",
        report: {
          progress: [
            {
              best_accuracy: 92,
              attempts: 1,
              completed: true,
              last_played_at: "2026-12-08T09:00:00Z",
              challenge: { level_number: 1, type: "PITCH" }
            },
            {
              best_accuracy: 48,
              attempts: 4,
              completed: false,
              last_played_at: "2026-12-08T09:10:00Z",
              challenge: { level_number: 2, type: "RHYTHM" }
            }
          ]
        }
      };
      // students is read twice: the roster, then the stats.
      const roster = fakeQuery({ data: ROSTER_ROWS, error: null });
      const stats = fakeQuery({ data: [kaiStats], error: null });
      const studentQueries = [roster, stats];
      const battles = fakeQuery({
        data: [
          {
            started_at: "2026-12-08T09:05:00Z",
            ended_at: "2026-12-08T09:09:00Z",
            character: { student_id: KAI_ID }
          }
        ],
        error: null
      });
      const tables = {
        classrooms: fakeQuery({ data: CLASSROOM_ROW, error: null }),
        challenges: fakeQuery({ data: WORLDS, error: null }),
        battles
      };
      const fallback = adminSupabase.from.getMockImplementation();
      adminSupabase.from.mockImplementation((table) =>
        table === "students"
          ? studentQueries.shift()
          : table in tables
            ? tables[table]
            : fallback(table)
      );

      const res = await request(app)
        .get("/api/reports/classrooms/7")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body.students[0]).toMatchObject({
        display_name: "Kai",
        current_world: { level_number: 2, title: "Note Forest" },
        worlds_cleared: 1,
        last_played_at: "2026-12-08T09:10:00.000Z",
        minutes_this_week: 4,
        pitch_accuracy: 92,
        rhythm_accuracy: 48,
        current_world_attempts: 4,
        needs_help: true
      });
      expect(res.body.students[1]).toMatchObject({
        display_name: "Nova",
        current_world: { level_number: 1, title: "Warm-Up Meadow" },
        last_played_at: null,
        minutes_this_week: 0,
        needs_help: false
      });
      expect(stats.in).toHaveBeenCalledWith("user_id", [KAI_ID, STUDENT.id]);
      expect(battles.in).toHaveBeenCalledWith("character.student_id", [
        KAI_ID,
        STUDENT.id
      ]);
      expect(battles.gte).toHaveBeenCalledWith(
        "started_at",
        expect.any(String)
      );
    });

    it("works out the class totals from the roster, with the student count and roster", async () => {
      const tables = classroomTables();

      const res = await request(app)
        .get("/api/reports/classrooms/7")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body.classroom).toEqual({ class_id: 7, name: "Room 101" });
      expect(res.body.report).toEqual(CLASS_REPORT);
      expect(res.body.student_count).toBe(2);
      expect(res.body.students.map((s) => s.display_name)).toEqual([
        "Kai",
        "Nova"
      ]);
      expect(res.body.students[0]).toMatchObject({
        user_id: KAI_ID,
        level: 3,
        total_score: 900
      });
      expect(tables.classrooms.eq).toHaveBeenCalledWith("class_id", 7);
      expect(tables.students.eq).toHaveBeenCalledWith("classroom_id", 7);
    });

    it("reports zeros for a classroom with no students yet", async () => {
      classroomTables({ roster: [] });

      const res = await request(app)
        .get("/api/reports/classrooms/7")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body.report).toEqual({
        average_score: 0,
        average_xp: 0,
        average_accuracy: 0,
        total_battles_won: 0,
        updated_at: null
      });
    });

    it.each([
      [
        "another teacher's classroom",
        { ...CLASSROOM_ROW, teacher_id: "teacher-other" }
      ],
      ["a classroom that doesn't exist", null]
    ])("returns 404 classroom_not_found for %s", async (_label, classroom) => {
      const tables = classroomTables({ classroom });

      const res = await request(app)
        .get("/api/reports/classrooms/7")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "classroom_not_found" });
      expect(tables.students.eq).not.toHaveBeenCalled();
    });

    it.each(["0", "-1", "abc", "1.5", "99999999999999999999"])(
      "returns 400 invalid_id for %s",
      async (id) => {
        const res = await request(app)
          .get(`/api/reports/classrooms/${id}`)
          .set("Cookie", asUser(TEACHER));

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ error: "invalid_id" });
        expect(adminSupabase.from).not.toHaveBeenCalledWith("classrooms");
      }
    );

    it.each([
      ["a student", STUDENT],
      ["a parent", PARENT]
    ])("returns 403 forbidden for %s", async (_label, user) => {
      const res = await request(app)
        .get("/api/reports/classrooms/7")
        .set("Cookie", asUser(user));

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app).get("/api/reports/classrooms/7");

      expect(res.status).toBe(401);
    });
  });
});
