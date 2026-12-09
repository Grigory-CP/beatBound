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

// System tests for parent accounts (US-09, US-13): real HTTP request →
// Express app → requireAuth → requireRole("PARENT") → body/id validation →
// parents service. Only the Supabase client (src/db/supabase.js) is a test double.
vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

const asUser = (user) => `bb_access=${user.token}`;
const KAI_ID = "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b";
const MIA_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

function useTables(tables) {
  const fallback = adminSupabase.from.getMockImplementation();
  adminSupabase.from.mockImplementation((table) =>
    table in tables ? tables[table] : fallback(table)
  );
}

// parent_students lookup used by every per-child endpoint.
const linked = () =>
  fakeQuery({
    data: { student_id: KAI_ID, student: { user: { display_name: "Kai" } } },
    error: null
  });
const notLinked = () => fakeQuery({ data: null, error: null });

const SETTINGS = {
  student_id: KAI_ID,
  random_rewards_enabled: false,
  daily_time_limit_min: 45,
  updated_at: "2026-11-27T18:00:00Z"
};

describe("parent accounts", () => {
  beforeEach(() => {
    resetFakeSupabase();
  });

  describe("POST /api/parents/link", () => {
    function linkSucceeds() {
      adminSupabase.rpc.mockResolvedValue({ data: KAI_ID, error: null });
      const students = fakeQuery({
        data: { user_id: KAI_ID, user: { display_name: "Kai" } },
        error: null
      });
      useTables({ students });
      return students;
    }

    it("links the child with the trimmed, uppercased code and returns them", async () => {
      const students = linkSucceeds();

      const res = await request(app)
        .post("/api/parents/link")
        .set("Cookie", asUser(PARENT))
        .send({ code: "  k7mp2qxz " });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        child: { user_id: KAI_ID, display_name: "Kai" }
      });
      expect(adminSupabase.rpc).toHaveBeenCalledWith("link_parent_to_student", {
        p_parent_id: PARENT.id,
        p_code: "K7MP2QXZ"
      });
      expect(students.eq).toHaveBeenCalledWith("user_id", KAI_ID);
    });

    it("returns 200 again when the same child is linked twice", async () => {
      linkSucceeds();

      for (let i = 0; i < 2; i += 1) {
        const res = await request(app)
          .post("/api/parents/link")
          .set("Cookie", asUser(PARENT))
          .send({ code: "K7MP2QXZ" });
        expect(res.status).toBe(200);
        expect(res.body.child.user_id).toBe(KAI_ID);
      }
      expect(adminSupabase.rpc).toHaveBeenCalledTimes(2);
    });

    it.each([
      ["no code", {}],
      ["an empty code", { code: "" }],
      ["a 7-character code", { code: "K7MP2QX" }],
      ["a 9-character code", { code: "K7MP2QXZA" }],
      ["a code with a dash", { code: "K7MP-2QX" }],
      ["a number", { code: 12345678 }]
    ])(
      "returns 400 invalid_code for %s without calling the database",
      async (_label, body) => {
        const res = await request(app)
          .post("/api/parents/link")
          .set("Cookie", asUser(PARENT))
          .send(body);

        expect(res.status).toBe(400);
        expect(res.body).toEqual({
          error: "invalid_code",
          message: "That parent link code isn't valid"
        });
        expect(adminSupabase.rpc).not.toHaveBeenCalled();
      }
    );

    it("returns 404 invalid_code with the same message for an unknown code", async () => {
      adminSupabase.rpc.mockResolvedValue({
        data: null,
        error: { message: "invalid_code" }
      });

      const res = await request(app)
        .post("/api/parents/link")
        .set("Cookie", asUser(PARENT))
        .send({ code: "ZZZZ9999" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: "invalid_code",
        message: "That parent link code isn't valid"
      });
    });

    it("hides other database errors behind 500 server_error", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      adminSupabase.rpc.mockResolvedValue({
        data: null,
        error: { message: "connection refused" }
      });

      const res = await request(app)
        .post("/api/parents/link")
        .set("Cookie", asUser(PARENT))
        .send({ code: "K7MP2QXZ" });

      expect(res.status).toBe(500);
      expect(res.body).toMatchObject({ error: "server_error" });
    });

    it.each([
      ["a student", STUDENT],
      ["a teacher", TEACHER]
    ])("returns 403 forbidden for %s", async (_label, user) => {
      const res = await request(app)
        .post("/api/parents/link")
        .set("Cookie", asUser(user))
        .send({ code: "K7MP2QXZ" });

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({ error: "forbidden" });
      expect(adminSupabase.rpc).not.toHaveBeenCalled();
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app)
        .post("/api/parents/link")
        .send({ code: "K7MP2QXZ" });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/parents/children", () => {
    it("lists the parent's linked children by name with level and XP", async () => {
      const links = fakeQuery({
        data: [
          {
            student: {
              user_id: MIA_ID,
              user: { display_name: "Mia" },
              character: { level: 2, xp: 140 }
            }
          },
          {
            student: {
              user_id: KAI_ID,
              user: { display_name: "Kai" },
              character: { level: 4, xp: 320 }
            }
          }
        ],
        error: null
      });
      useTables({ parent_students: links });

      const res = await request(app)
        .get("/api/parents/children")
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        children: [
          { user_id: KAI_ID, display_name: "Kai", level: 4, xp: 320 },
          { user_id: MIA_ID, display_name: "Mia", level: 2, xp: 140 }
        ]
      });
      expect(links.eq).toHaveBeenCalledWith("parent_id", PARENT.id);
    });

    it("returns an empty list for a parent with no linked children", async () => {
      useTables({ parent_students: fakeQuery({ data: [], error: null }) });

      const res = await request(app)
        .get("/api/parents/children")
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ children: [] });
    });

    it("returns 403 forbidden for a student", async () => {
      const res = await request(app)
        .get("/api/parents/children")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(403);
    });
  });

  describe("GET /api/parents/children/:id/report", () => {
    function reportTables(link) {
      const tables = {
        parent_students: link,
        student_reports: fakeQuery({
          data: {
            report_id: 11,
            total_score: 1450,
            battles_played: 6,
            battles_won: 4,
            average_accuracy: 76.5
          },
          error: null
        }),
        level_progress: fakeQuery({
          data: [
            {
              best_score: 90,
              best_accuracy: 48,
              attempts: 3,
              completed: false,
              last_played_at: "2026-11-21T10:00:00Z",
              challenge: { level_number: 3, title: "High Hopes", type: "PITCH" }
            }
          ],
          error: null
        })
      };
      useTables(tables);
      return tables;
    }

    it("returns a linked child's report through the reports service", async () => {
      const tables = reportTables(linked());

      const res = await request(app)
        .get(`/api/parents/children/${KAI_ID}/report`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body.student).toEqual({
        user_id: KAI_ID,
        display_name: "Kai"
      });
      expect(res.body.report).toEqual({
        total_score: 1450,
        battles_played: 6,
        battles_won: 4,
        average_accuracy: 76.5
      });
      expect(res.body.levels).toHaveLength(1);
      expect(res.body.struggling).toHaveLength(1);
      expect(tables.parent_students.eq).toHaveBeenCalledWith(
        "parent_id",
        PARENT.id
      );
      expect(tables.parent_students.eq).toHaveBeenCalledWith(
        "student_id",
        KAI_ID
      );
    });

    it("returns 404 student_not_found for a child the parent isn't linked to", async () => {
      const tables = reportTables(notLinked());

      const res = await request(app)
        .get(`/api/parents/children/${KAI_ID}/report`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "student_not_found" });
      expect(tables.student_reports.eq).not.toHaveBeenCalled();
    });

    it.each(["123", "not-a-uuid"])(
      "returns 400 invalid_id for %s",
      async (id) => {
        const res = await request(app)
          .get(`/api/parents/children/${id}/report`)
          .set("Cookie", asUser(PARENT));

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ error: "invalid_id" });
        expect(adminSupabase.from).not.toHaveBeenCalledWith("parent_students");
      }
    );

    it("returns 403 forbidden for a teacher", async () => {
      const res = await request(app)
        .get(`/api/parents/children/${KAI_ID}/report`)
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(403);
    });
  });

  describe("GET /api/parents/children/:id/settings", () => {
    it("returns a linked child's game settings", async () => {
      const settings = fakeQuery({ data: SETTINGS, error: null });
      useTables({ parent_students: linked(), game_settings: settings });

      const res = await request(app)
        .get(`/api/parents/children/${KAI_ID}/settings`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ settings: SETTINGS });
      expect(settings.eq).toHaveBeenCalledWith("student_id", KAI_ID);
    });

    it("falls back to the column defaults when the row is missing", async () => {
      useTables({
        parent_students: linked(),
        game_settings: fakeQuery({ data: null, error: null })
      });

      const res = await request(app)
        .get(`/api/parents/children/${KAI_ID}/settings`)
        .set("Cookie", asUser(PARENT));

      expect(res.body.settings).toEqual({
        student_id: KAI_ID,
        random_rewards_enabled: false,
        daily_time_limit_min: null,
        updated_at: null
      });
    });

    it("returns 404 student_not_found for an unlinked child", async () => {
      const settings = fakeQuery({ data: SETTINGS, error: null });
      useTables({ parent_students: notLinked(), game_settings: settings });

      const res = await request(app)
        .get(`/api/parents/children/${KAI_ID}/settings`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "student_not_found" });
      expect(settings.eq).not.toHaveBeenCalled();
    });
  });

  describe("PATCH /api/parents/settings", () => {
    function settingsTables(link = linked()) {
      const settings = fakeQuery({
        data: {
          ...SETTINGS,
          random_rewards_enabled: true,
          daily_time_limit_min: null
        },
        error: null
      });
      useTables({ parent_students: link, game_settings: settings });
      return settings;
    }

    it("upserts only the given settings for a linked child", async () => {
      const settings = settingsTables();

      const res = await request(app)
        .patch("/api/parents/settings")
        .set("Cookie", asUser(PARENT))
        .send({
          student_id: KAI_ID,
          random_rewards_enabled: true,
          daily_time_limit_min: null,
          sound_enabled: false,
          favourite_colour: "green"
        });

      expect(res.status).toBe(200);
      expect(res.body.settings).toMatchObject({
        random_rewards_enabled: true,
        daily_time_limit_min: null
      });
      // Unknown keys (including the removed sound_enabled) are dropped; only
      // the known fields reach the database.
      expect(settings.upsert).toHaveBeenCalledWith(
        {
          student_id: KAI_ID,
          random_rewards_enabled: true,
          daily_time_limit_min: null
        },
        { onConflict: "student_id" }
      );
    });

    it.each([1, 1440])("accepts a daily limit of %i minutes", async (limit) => {
      const settings = settingsTables();

      const res = await request(app)
        .patch("/api/parents/settings")
        .set("Cookie", asUser(PARENT))
        .send({ student_id: KAI_ID, daily_time_limit_min: limit });

      expect(res.status).toBe(200);
      expect(settings.upsert).toHaveBeenCalledWith(
        { student_id: KAI_ID, daily_time_limit_min: limit },
        { onConflict: "student_id" }
      );
    });

    it.each([
      ["no settings", {}],
      ["only unknown fields", { volume: 5 }],
      ["only the removed sound_enabled", { sound_enabled: false }],
      [
        "random_rewards_enabled as a string",
        { random_rewards_enabled: "false" }
      ],
      ["random_rewards_enabled as a number", { random_rewards_enabled: 0 }],
      ["random_rewards_enabled as null", { random_rewards_enabled: null }],
      ["daily_time_limit_min of 0", { daily_time_limit_min: 0 }],
      ["daily_time_limit_min of 1441", { daily_time_limit_min: 1441 }],
      ["daily_time_limit_min of 30.5", { daily_time_limit_min: 30.5 }],
      ["daily_time_limit_min as a string", { daily_time_limit_min: "30" }]
    ])("returns 400 invalid_fields for %s", async (_label, fields) => {
      const settings = settingsTables();

      const res = await request(app)
        .patch("/api/parents/settings")
        .set("Cookie", asUser(PARENT))
        .send({ student_id: KAI_ID, ...fields });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "invalid_fields" });
      expect(settings.upsert).not.toHaveBeenCalled();
    });

    it.each([
      ["a missing student_id", {}],
      ["a non-UUID student_id", { student_id: "42" }]
    ])("returns 400 invalid_id for %s", async (_label, body) => {
      const res = await request(app)
        .patch("/api/parents/settings")
        .set("Cookie", asUser(PARENT))
        .send({ ...body, daily_time_limit_min: 30 });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "invalid_id" });
    });

    it("returns 404 student_not_found for an unlinked child and writes nothing", async () => {
      const settings = settingsTables(notLinked());

      const res = await request(app)
        .patch("/api/parents/settings")
        .set("Cookie", asUser(PARENT))
        .send({ student_id: KAI_ID, daily_time_limit_min: 30 });

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "student_not_found" });
      expect(settings.upsert).not.toHaveBeenCalled();
    });

    it.each([
      ["a student", STUDENT],
      ["a teacher", TEACHER]
    ])("returns 403 forbidden for %s", async (_label, user) => {
      const res = await request(app)
        .patch("/api/parents/settings")
        .set("Cookie", asUser(user))
        .send({ student_id: KAI_ID, daily_time_limit_min: 30 });

      expect(res.status).toBe(403);
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app)
        .patch("/api/parents/settings")
        .send({ student_id: KAI_ID, daily_time_limit_min: 30 });

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/parents/link for a second child", () => {
    it("links Mia after Kai and both are listed", async () => {
      adminSupabase.rpc
        .mockResolvedValueOnce({ data: KAI_ID, error: null })
        .mockResolvedValueOnce({ data: MIA_ID, error: null });
      const students = fakeQuery(null);
      students.maybeSingle
        .mockResolvedValueOnce({
          data: { user_id: KAI_ID, user: { display_name: "Kai" } },
          error: null
        })
        .mockResolvedValueOnce({
          data: { user_id: MIA_ID, user: { display_name: "Mia" } },
          error: null
        });
      useTables({ students });

      const first = await request(app)
        .post("/api/parents/link")
        .set("Cookie", asUser(PARENT))
        .send({ code: "K7MP2QXZ" });
      const second = await request(app)
        .post("/api/parents/link")
        .set("Cookie", asUser(PARENT))
        .send({ code: "M1AB2CD3" });

      expect(first.body.child.user_id).toBe(KAI_ID);
      expect(second.status).toBe(200);
      expect(second.body.child).toEqual({
        user_id: MIA_ID,
        display_name: "Mia"
      });
      expect(adminSupabase.rpc).toHaveBeenLastCalledWith(
        "link_parent_to_student",
        { p_parent_id: PARENT.id, p_code: "M1AB2CD3" }
      );
    });
  });

  describe("DELETE /api/parents/children/:id", () => {
    // parent_students is read twice: the delete (returns the removed rows),
    // then a head count of the parents still linked to the child.
    function unlinkTables({ removed, remaining }) {
      const del = fakeQuery({ data: removed, error: null });
      const count = fakeQuery({ count: remaining, error: null });
      const settings = fakeQuery({ data: null, error: null });
      const queue = [del, count];
      const fallback = adminSupabase.from.getMockImplementation();
      adminSupabase.from.mockImplementation((table) => {
        if (table === "parent_students") return queue.shift();
        if (table === "game_settings") return settings;
        return fallback(table);
      });
      return { del, count, settings };
    }

    it("unlinks the parent's own child and keeps the settings when another parent is linked", async () => {
      const tables = unlinkTables({
        removed: [{ student_id: KAI_ID }],
        remaining: 1
      });

      const res = await request(app)
        .delete(`/api/parents/children/${KAI_ID.toUpperCase()}`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ student_id: KAI_ID, settings_reset: false });
      expect(tables.del.delete).toHaveBeenCalled();
      expect(tables.del.eq).toHaveBeenCalledWith("parent_id", PARENT.id);
      expect(tables.del.eq).toHaveBeenCalledWith("student_id", KAI_ID);
      expect(tables.count.eq).toHaveBeenCalledWith("student_id", KAI_ID);
      expect(tables.settings.update).not.toHaveBeenCalled();
    });

    it("resets the time limit and random rewards when the last parent unlinks", async () => {
      const tables = unlinkTables({
        removed: [{ student_id: KAI_ID }],
        remaining: 0
      });

      const res = await request(app)
        .delete(`/api/parents/children/${KAI_ID}`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ student_id: KAI_ID, settings_reset: true });
      expect(tables.settings.update).toHaveBeenCalledWith({
        daily_time_limit_min: null,
        random_rewards_enabled: false
      });
      expect(tables.settings.eq).toHaveBeenCalledWith("student_id", KAI_ID);
    });

    it("returns 404 student_not_found for a child the parent isn't linked to", async () => {
      const tables = unlinkTables({ removed: [], remaining: 1 });

      const res = await request(app)
        .delete(`/api/parents/children/${MIA_ID}`)
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ error: "student_not_found" });
      expect(tables.del.eq).toHaveBeenCalledWith("parent_id", PARENT.id);
      expect(tables.count.select).not.toHaveBeenCalled();
      expect(tables.settings.update).not.toHaveBeenCalled();
    });

    it("returns 400 invalid_id for a malformed id without touching the database", async () => {
      const res = await request(app)
        .delete("/api/parents/children/not-a-uuid")
        .set("Cookie", asUser(PARENT));

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "invalid_id" });
      expect(adminSupabase.from).not.toHaveBeenCalledWith("parent_students");
    });

    it.each([
      ["a student", STUDENT],
      ["a teacher", TEACHER]
    ])("returns 403 forbidden for %s", async (_label, user) => {
      const res = await request(app)
        .delete(`/api/parents/children/${KAI_ID}`)
        .set("Cookie", asUser(user));

      expect(res.status).toBe(403);
      expect(adminSupabase.from).not.toHaveBeenCalledWith("parent_students");
    });

    it("returns 401 unauthorized when there is no cookie", async () => {
      const res = await request(app).delete(`/api/parents/children/${KAI_ID}`);

      expect(res.status).toBe(401);
    });
  });
});
