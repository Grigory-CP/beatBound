import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app.js";
import { adminSupabase, createUserClient } from "../../src/db/supabase.js";
import {
  fakeQuery,
  resetFakeSupabase,
  STUDENT,
  TEACHER
} from "../helpers/fakeSupabase.js";

// System test for "teacher creates and lists classrooms": real HTTP request →
// Express app → requireAuth → requireRole → route validation → service.
// Only the Supabase client (src/db/supabase.js) is a test double.
vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

const ROOM_101 = {
  class_id: 7,
  name: "Room 101",
  class_code: "K7MP2Q",
  is_active: true,
  created_at: "2026-11-01T09:00:00Z"
};

const asUser = (user) => `bb_access=${user.token}`;

describe("teacher creates and lists classrooms", () => {
  beforeEach(() => {
    resetFakeSupabase();
  });

  describe("POST /api/classrooms", () => {
    it("creates the classroom for the logged-in teacher with the trimmed name", async () => {
      adminSupabase.rpc.mockResolvedValue({ data: [ROOM_101], error: null });

      const res = await request(app)
        .post("/api/classrooms")
        .set("Cookie", asUser(TEACHER))
        .send({ name: "  Room 101  " });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ classroom: ROOM_101 });
      expect(adminSupabase.auth.getUser).toHaveBeenCalledWith(TEACHER.token);
      expect(adminSupabase.rpc).toHaveBeenCalledTimes(1);
      expect(adminSupabase.rpc).toHaveBeenCalledWith("create_classroom", {
        p_teacher_id: TEACHER.id,
        p_name: "Room 101"
      });
    });

    it("also accepts the token as an Authorization: Bearer header", async () => {
      adminSupabase.rpc.mockResolvedValue({ data: [ROOM_101], error: null });

      const res = await request(app)
        .post("/api/classrooms")
        .set("Authorization", `Bearer ${TEACHER.token}`)
        .send({ name: "Room 101" });

      expect(res.status).toBe(201);
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app)
        .post("/api/classrooms")
        .send({ name: "Room 101" });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ error: "unauthorized" });
      expect(adminSupabase.auth.getUser).not.toHaveBeenCalled();
      expect(adminSupabase.rpc).not.toHaveBeenCalled();
    });

    it("returns 401 session_expired for a token Supabase rejects", async () => {
      const res = await request(app)
        .post("/api/classrooms")
        .set("Cookie", "bb_access=expired-token")
        .send({ name: "Room 101" });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ error: "session_expired" });
      expect(adminSupabase.rpc).not.toHaveBeenCalled();
    });

    it("returns 403 forbidden for a student", async () => {
      const res = await request(app)
        .post("/api/classrooms")
        .set("Cookie", asUser(STUDENT))
        .send({ name: "Room 101" });

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
      expect(adminSupabase.rpc).not.toHaveBeenCalled();
    });

    it.each([
      ["an empty name", { name: "" }],
      ["a name of only spaces", { name: "   " }],
      ["no name", {}]
    ])("returns 400 missing_field for %s", async (_label, body) => {
      const res = await request(app)
        .post("/api/classrooms")
        .set("Cookie", asUser(TEACHER))
        .send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: "missing_field",
        message: "name is required"
      });
      expect(adminSupabase.rpc).not.toHaveBeenCalled();
    });

    it("hides a database error behind 500 server_error", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      adminSupabase.rpc.mockResolvedValue({
        data: null,
        error: { message: "connection refused" }
      });

      const res = await request(app)
        .post("/api/classrooms")
        .set("Cookie", asUser(TEACHER))
        .send({ name: "Room 101" });

      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: "server_error",
        message: "Something went wrong"
      });
    });
  });

  describe("GET /api/classrooms", () => {
    it("lists the teacher's classrooms through the user-scoped client", async () => {
      const query = fakeQuery({ data: [ROOM_101], error: null });
      const userClient = { from: vi.fn(() => query) };
      createUserClient.mockReturnValue(userClient);

      const res = await request(app)
        .get("/api/classrooms")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ classrooms: [ROOM_101] });
      // RLS applies: the query goes through a client built from the user's token.
      expect(createUserClient).toHaveBeenCalledWith(TEACHER.token);
      expect(userClient.from).toHaveBeenCalledWith("classrooms");
      expect(query.eq).toHaveBeenCalledWith("teacher_id", TEACHER.id);
    });

    it("returns 403 forbidden for a student", async () => {
      const res = await request(app)
        .get("/api/classrooms")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
    });
  });

  describe("PATCH /api/classrooms/:id (archive and restore)", () => {
    function updateReturns(row) {
      const query = fakeQuery({ data: row, error: null });
      const userClient = { from: vi.fn(() => query) };
      createUserClient.mockReturnValue(userClient);
      return query;
    }

    it.each([
      ["archives", false],
      ["restores", true]
    ])(
      "%s the teacher's class through the user-scoped client",
      async (_label, isActive) => {
        const query = updateReturns({ ...ROOM_101, is_active: isActive });

        const res = await request(app)
          .patch("/api/classrooms/7")
          .set("Cookie", asUser(TEACHER))
          .send({ is_active: isActive });

        expect(res.status).toBe(200);
        expect(res.body.classroom.is_active).toBe(isActive);
        expect(query.update).toHaveBeenCalledWith({ is_active: isActive });
        expect(query.eq).toHaveBeenCalledWith("class_id", 7);
        expect(createUserClient).toHaveBeenCalledWith(TEACHER.token);
      }
    );

    it("returns 404 classroom_not_found when RLS hides another teacher's class", async () => {
      updateReturns(null);

      const res = await request(app)
        .patch("/api/classrooms/8")
        .set("Cookie", asUser(TEACHER))
        .send({ is_active: true });

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "classroom_not_found" });
    });

    it("returns 403 forbidden for a student", async () => {
      const res = await request(app)
        .patch("/api/classrooms/7")
        .set("Cookie", asUser(STUDENT))
        .send({ is_active: true });

      expect(res.status).toBe(403);
    });
  });

  describe("PATCH /api/classrooms/mine (student joins a new class)", () => {
    const NEW_ROOM = { class_id: 9, name: "Room 202", teacher_id: TEACHER.id };

    // Each table answers its queries in order: students (current class,
    // update, re-read), classrooms (code lookup, re-read).
    function joinTables({ currentActive, codeMatch }) {
      const students = [
        fakeQuery({
          data: { classroom_id: 7, classroom: { is_active: currentActive } },
          error: null
        }),
        fakeQuery({ data: null, error: null }),
        fakeQuery({
          data: { classroom_id: 9, parent_link_code: "PARENT12" },
          error: null
        })
      ];
      const classrooms = [
        fakeQuery({ data: codeMatch ? { class_id: 9 } : null, error: null }),
        fakeQuery({ data: { ...NEW_ROOM, is_active: true }, error: null })
      ];
      const seen = { students: [...students], classrooms: [...classrooms] };
      const fallback = adminSupabase.from.getMockImplementation();
      adminSupabase.from.mockImplementation((table) => {
        if (table === "students") return students.shift();
        if (table === "classrooms") return classrooms.shift();
        return fallback(table);
      });
      return seen;
    }

    it("moves a student from an archived class into the new one", async () => {
      const tables = joinTables({ currentActive: false, codeMatch: true });

      const res = await request(app)
        .patch("/api/classrooms/mine")
        .set("Cookie", asUser(STUDENT))
        .send({ class_code: " r2d2c3 " });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        classroom: {
          class_id: 9,
          name: "Room 202",
          teacher_name: TEACHER.displayName,
          is_active: true,
          parent_link_code: "PARENT12"
        }
      });
      const [lookup, update] = [tables.classrooms[0], tables.students[1]];
      expect(lookup.eq).toHaveBeenCalledWith("class_code", "R2D2C3");
      expect(lookup.eq).toHaveBeenCalledWith("is_active", true);
      expect(update.update).toHaveBeenCalledWith({ classroom_id: 9 });
      expect(update.eq).toHaveBeenCalledWith("user_id", STUDENT.id);
    });

    it("returns 409 class_still_active while the student's class is active", async () => {
      const tables = joinTables({ currentActive: true, codeMatch: true });

      const res = await request(app)
        .patch("/api/classrooms/mine")
        .set("Cookie", asUser(STUDENT))
        .send({ class_code: "R2D2C3" });

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ error: "class_still_active" });
      expect(tables.students[1].update).not.toHaveBeenCalled();
    });

    it("returns 404 invalid_class_code for an unknown or archived code", async () => {
      const tables = joinTables({ currentActive: false, codeMatch: false });

      const res = await request(app)
        .patch("/api/classrooms/mine")
        .set("Cookie", asUser(STUDENT))
        .send({ class_code: "ZZZZ99" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: "invalid_class_code",
        message: "That class code doesn't exist"
      });
      expect(tables.students[1].update).not.toHaveBeenCalled();
    });

    it.each([{}, { class_code: "ABC" }, { class_code: "ABC-12" }])(
      "returns 400 invalid_class_code for %o without touching the database",
      async (body) => {
        const res = await request(app)
          .patch("/api/classrooms/mine")
          .set("Cookie", asUser(STUDENT))
          .send(body);

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ error: "invalid_class_code" });
        expect(adminSupabase.from).not.toHaveBeenCalledWith("students");
      }
    );

    it("returns 403 forbidden for a teacher", async () => {
      const res = await request(app)
        .patch("/api/classrooms/mine")
        .set("Cookie", asUser(TEACHER))
        .send({ class_code: "R2D2C3" });

      expect(res.status).toBe(403);
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app)
        .patch("/api/classrooms/mine")
        .send({ class_code: "R2D2C3" });

      expect(res.status).toBe(401);
    });
  });
});
