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

// System tests for leaderboards (US-11, US-12): real HTTP request → Express
// app → requireAuth → requireRole → id validation → leaderboards service.
// Only the Supabase client (src/db/supabase.js) is a test double.
vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

const asUser = (user) => `bb_access=${user.token}`;

function useTables(tables) {
  const fallback = adminSupabase.from.getMockImplementation();
  adminSupabase.from.mockImplementation((table) =>
    table in tables ? tables[table] : fallback(table)
  );
}

// One students row as getRoster selects it.
function rosterRow(userId, displayName, totalScore, accuracy, level = 1) {
  return {
    user_id: userId,
    username: displayName.toLowerCase(),
    user: { display_name: displayName },
    character: { level, xp: 0 },
    report:
      totalScore === null
        ? null
        : {
            total_score: totalScore,
            battles_played: 3,
            battles_won: 1,
            average_accuracy: accuracy
          }
  };
}

const ranks = (body) =>
  body.leaderboard.map((row) => [row.rank, row.display_name]);

describe("leaderboards", () => {
  beforeEach(() => {
    resetFakeSupabase();
  });

  describe("GET /api/leaderboards/classroom/:id", () => {
    const ROSTER = [
      rosterRow("s-dee", "Dee", 700, 70),
      rosterRow("s-cy", "Cy", 700, 85),
      rosterRow("s-eli", "Eli", null, null),
      rosterRow(STUDENT.id, "Nova", 900, 80, 4),
      rosterRow("s-ben", "Ben", 700, 85)
    ];

    // For a teacher: classrooms (ownership, maybeSingle) + students (roster).
    function teacherTables(roster = ROSTER, teacherId = TEACHER.id) {
      const tables = {
        classrooms: fakeQuery({ data: { teacher_id: teacherId }, error: null }),
        students: fakeQuery({ data: roster, error: null })
      };
      useTables(tables);
      return tables;
    }

    it("ranks by score, then accuracy, then name, with ties sharing a rank (1, 2, 2, 4)", async () => {
      teacherTables();

      const res = await request(app)
        .get("/api/leaderboards/classroom/7")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(ranks(res.body)).toEqual([
        [1, "Nova"],
        [2, "Ben"],
        [2, "Cy"],
        [4, "Dee"],
        [5, "Eli"]
      ]);
      expect(res.body.leaderboard[0]).toEqual({
        rank: 1,
        user_id: STUDENT.id,
        display_name: "Nova",
        level: 4,
        // No avatar/title in the row yet: the starter look is used.
        avatar: "pip",
        title: "newcomer",
        total_score: 900,
        average_accuracy: 80,
        is_me: false
      });
      // A student without a report row counts as 0 points.
      expect(res.body.leaderboard[4]).toMatchObject({
        total_score: 0,
        average_accuracy: 0
      });
    });

    it("keeps a three-way tie on the same rank and skips the next ranks (1, 1, 1, 4)", async () => {
      teacherTables([
        rosterRow("s-a", "Ada", 500, 90),
        rosterRow("s-d", "Dax", 100, 50),
        rosterRow("s-c", "Cal", 500, 90),
        rosterRow("s-b", "Bo", 500, 90)
      ]);

      const res = await request(app)
        .get("/api/leaderboards/classroom/7")
        .set("Cookie", asUser(TEACHER));

      expect(ranks(res.body)).toEqual([
        [1, "Ada"],
        [1, "Bo"],
        [1, "Cal"],
        [4, "Dax"]
      ]);
    });

    it("lets a student in the classroom see it, with is_me only on their own row", async () => {
      // students is read twice: maybeSingle for the viewer's classroom,
      // then a plain await for the roster.
      const students = fakeQuery(
        { data: ROSTER, error: null },
        { data: { classroom_id: 7 }, error: null }
      );
      useTables({ students });

      const res = await request(app)
        .get("/api/leaderboards/classroom/7")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(200);
      const mine = res.body.leaderboard.filter((row) => row.is_me);
      expect(mine).toHaveLength(1);
      expect(mine[0]).toMatchObject({ user_id: STUDENT.id, rank: 1 });
      expect(students.eq).toHaveBeenCalledWith("user_id", STUDENT.id);
      expect(students.eq).toHaveBeenCalledWith("classroom_id", 7);
    });

    it("returns 404 classroom_not_found to a student from another classroom", async () => {
      const students = fakeQuery(
        { data: ROSTER, error: null },
        { data: { classroom_id: 8 }, error: null }
      );
      useTables({ students });

      const res = await request(app)
        .get("/api/leaderboards/classroom/7")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "classroom_not_found" });
      expect(students.eq).not.toHaveBeenCalledWith("classroom_id", 7);
    });

    it.each([
      ["another teacher's classroom", { teacher_id: "teacher-other" }],
      ["a classroom that doesn't exist", null]
    ])(
      "returns 404 classroom_not_found to a teacher for %s",
      async (_label, row) => {
        const tables = {
          classrooms: fakeQuery({ data: row, error: null }),
          students: fakeQuery({ data: ROSTER, error: null })
        };
        useTables(tables);

        const res = await request(app)
          .get("/api/leaderboards/classroom/7")
          .set("Cookie", asUser(TEACHER));

        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({ error: "classroom_not_found" });
        expect(tables.students.eq).not.toHaveBeenCalled();
      }
    );

    it("returns an empty leaderboard for a classroom with no students", async () => {
      teacherTables([]);

      const res = await request(app)
        .get("/api/leaderboards/classroom/7")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ leaderboard: [] });
    });

    it.each(["0", "-3", "abc", "2.5"])(
      "returns 400 invalid_id for %s",
      async (id) => {
        const res = await request(app)
          .get(`/api/leaderboards/classroom/${id}`)
          .set("Cookie", asUser(TEACHER));

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ error: "invalid_id" });
        expect(adminSupabase.from).not.toHaveBeenCalledWith("classrooms");
      }
    );

    it("returns 403 forbidden for a parent", async () => {
      const res = await request(app)
        .get("/api/leaderboards/classroom/7")
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app).get("/api/leaderboards/classroom/7");

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/leaderboards/global", () => {
    function reportRow(id, name, averageScore, battlesWon, isActive = true) {
      return {
        classroom_id: id,
        average_score: averageScore,
        average_accuracy: 70,
        total_battles_won: battlesWon,
        classroom: { name, is_active: isActive }
      };
    }

    function useGlobal(rows) {
      const query = fakeQuery({ data: rows, error: null });
      useTables({ classroom_reports: query });
      return query;
    }

    it("ranks active classrooms by average score then battles won, with shared ranks", async () => {
      const query = useGlobal([
        reportRow(4, "Room D", 99, 30, false),
        reportRow(2, "Room B", 88.5, 10),
        reportRow(5, "Room E", 50, 0),
        reportRow(3, "Room C", 88.5, 7),
        reportRow(1, "Room A", 88.5, 10)
      ]);

      const res = await request(app)
        .get("/api/leaderboards/global")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(200);
      expect(res.body.leaderboard.map((r) => [r.rank, r.name])).toEqual([
        [1, "Room A"],
        [1, "Room B"],
        [3, "Room C"],
        [4, "Room E"]
      ]);
      expect(query.eq).toHaveBeenCalledWith("classroom.is_active", true);
      expect(query.order).toHaveBeenCalledWith("average_score", {
        ascending: false
      });
      expect(query.limit).toHaveBeenCalledWith(20);
    });

    it("returns class names and totals only, no student data", async () => {
      const query = useGlobal([reportRow(1, "Room A", 88.5, 10)]);

      const res = await request(app)
        .get("/api/leaderboards/global")
        .set("Cookie", asUser(TEACHER));

      expect(res.body.leaderboard).toEqual([
        {
          rank: 1,
          class_id: 1,
          name: "Room A",
          average_score: 88.5,
          average_accuracy: 70,
          total_battles_won: 10
        }
      ]);
      const [selected] = query.select.mock.calls[0];
      expect(selected).not.toMatch(/students|users|display_name/);
    });

    it("returns at most the top 20 classrooms", async () => {
      useGlobal(
        Array.from({ length: 25 }, (_, i) =>
          reportRow(i + 1, `Room ${String(i + 1).padStart(2, "0")}`, 100 - i, 0)
        )
      );

      const res = await request(app)
        .get("/api/leaderboards/global")
        .set("Cookie", asUser(STUDENT));

      expect(res.body.leaderboard).toHaveLength(20);
      expect(res.body.leaderboard.at(-1)).toMatchObject({
        rank: 20,
        name: "Room 20"
      });
    });

    it("is open to any logged-in user, including parents", async () => {
      useGlobal([]);

      const res = await request(app)
        .get("/api/leaderboards/global")
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ leaderboard: [] });
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app).get("/api/leaderboards/global");

      expect(res.status).toBe(401);
    });
  });
});
