import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app.js";
import { adminSupabase, newAuthClient } from "../../src/db/supabase.js";
import {
  fakeQuery,
  PARENT,
  resetFakeSupabase,
  STUDENT,
  TEACHER
} from "../helpers/fakeSupabase.js";

// System tests for the settings page (Dec 9, 2026): real HTTP request →
// Express app → requireAuth/requireRole → account service. Only the Supabase
// client is a test double.
vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

const asUser = (user) => `bb_access=${user.token}`;
const LOGIN_EMAIL = {
  [TEACHER.id]: "samira@school.org",
  [PARENT.id]: "lee@home.org",
  [STUDENT.id]: "nova_k@students.beatbound.app"
};

let signIn;
beforeEach(() => {
  resetFakeSupabase();
  adminSupabase.auth.admin.getUserById.mockImplementation(async (id) => ({
    data: { user: { id, email: LOGIN_EMAIL[id] } },
    error: null
  }));
  adminSupabase.auth.admin.updateUserById.mockResolvedValue({
    data: {},
    error: null
  });
  // The current password is "right-password" for everyone.
  signIn = vi.fn(async ({ email, password }) => {
    const id = Object.keys(LOGIN_EMAIL).find(
      (key) => LOGIN_EMAIL[key] === email
    );
    return password === "right-password"
      ? { data: { user: { id } }, error: null }
      : { data: { user: null }, error: { message: "Invalid login" } };
  });
  newAuthClient.mockReturnValue({ auth: { signInWithPassword: signIn } });
});

function useTables(tables) {
  const fallback = adminSupabase.from.getMockImplementation();
  adminSupabase.from.mockImplementation((table) =>
    table in tables ? tables[table] : fallback(table)
  );
}

describe("account settings", () => {
  describe("GET /api/account", () => {
    it("returns a teacher's email", async () => {
      const res = await request(app)
        .get("/api/account")
        .set("Cookie", asUser(TEACHER));

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        account: {
          role: "TEACHER",
          display_name: TEACHER.displayName,
          email: "samira@school.org"
        }
      });
    });

    it("returns a student's username, daily limit and minutes played today", async () => {
      useTables({
        students: fakeQuery({
          data: {
            username: "nova_k",
            minutes_played_today: 12,
            last_played_at: new Date().toISOString()
          },
          error: null
        }),
        game_settings: fakeQuery({
          data: { daily_time_limit_min: 30 },
          error: null
        })
      });

      const res = await request(app)
        .get("/api/account")
        .set("Cookie", asUser(STUDENT));

      expect(res.status).toBe(200);
      expect(res.body.account).toEqual({
        role: "STUDENT",
        display_name: STUDENT.displayName,
        username: "nova_k",
        daily_time_limit_min: 30,
        minutes_played_today: 12
      });
    });

    it("counts 0 minutes today when the student last played yesterday", async () => {
      useTables({
        students: fakeQuery({
          data: {
            username: "nova_k",
            minutes_played_today: 25,
            last_played_at: "2020-01-01T10:00:00Z"
          },
          error: null
        }),
        game_settings: fakeQuery({ data: null, error: null })
      });

      const res = await request(app)
        .get("/api/account")
        .set("Cookie", asUser(STUDENT));

      expect(res.body.account).toMatchObject({
        daily_time_limit_min: null,
        minutes_played_today: 0
      });
    });

    it("returns 401 without a session", async () => {
      const res = await request(app).get("/api/account");
      expect(res.status).toBe(401);
    });
  });

  describe("PATCH /api/account/password", () => {
    it.each([
      ["a teacher", TEACHER],
      ["a parent", PARENT],
      ["a student", STUDENT]
    ])(
      "changes the password for %s after checking the current one",
      async (_l, user) => {
        const res = await request(app)
          .patch("/api/account/password")
          .set("Cookie", asUser(user))
          .send({
            current_password: "right-password",
            new_password: "new-secret-9"
          });

        expect(res.status).toBe(200);
        expect(signIn).toHaveBeenCalledWith({
          email: LOGIN_EMAIL[user.id],
          password: "right-password"
        });
        expect(adminSupabase.auth.admin.updateUserById).toHaveBeenCalledWith(
          user.id,
          { password: "new-secret-9" }
        );
      }
    );

    it("returns 401 wrong_password and changes nothing for a wrong current password", async () => {
      const res = await request(app)
        .patch("/api/account/password")
        .set("Cookie", asUser(TEACHER))
        .send({ current_password: "oops", new_password: "new-secret-9" });

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ error: "wrong_password" });
      expect(adminSupabase.auth.admin.updateUserById).not.toHaveBeenCalled();
    });

    it("returns 400 weak_password for a password under 8 characters", async () => {
      const res = await request(app)
        .patch("/api/account/password")
        .set("Cookie", asUser(TEACHER))
        .send({ current_password: "right-password", new_password: "short" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "weak_password" });
      expect(signIn).not.toHaveBeenCalled();
    });
  });

  describe("PATCH /api/account/email", () => {
    it("changes a parent's login email and profile email", async () => {
      const users = fakeQuery({ data: null, error: null });
      const fallback = adminSupabase.from.getMockImplementation();
      // requireAuth reads users too, so keep the default lookup and only
      // capture the update.
      adminSupabase.from.mockImplementation((table) => {
        const query = fallback(table);
        if (table === "users") query.update = users.update;
        return query;
      });

      const res = await request(app)
        .patch("/api/account/email")
        .set("Cookie", asUser(PARENT))
        .send({ current_password: "right-password", email: " Lee@New.org " });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ email: "lee@new.org" });
      expect(adminSupabase.auth.admin.updateUserById).toHaveBeenCalledWith(
        PARENT.id,
        { email: "lee@new.org", email_confirm: true }
      );
      expect(users.update).toHaveBeenCalledWith({ email: "lee@new.org" });
    });

    it("returns 409 account_exists when another account uses the email", async () => {
      adminSupabase.auth.admin.updateUserById.mockResolvedValue({
        data: null,
        error: {
          message: "A user with this email address has already been registered"
        }
      });

      const res = await request(app)
        .patch("/api/account/email")
        .set("Cookie", asUser(TEACHER))
        .send({
          current_password: "right-password",
          email: "taken@school.org"
        });

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ error: "account_exists" });
    });

    it("returns 400 invalid_email for a malformed address", async () => {
      const res = await request(app)
        .patch("/api/account/email")
        .set("Cookie", asUser(TEACHER))
        .send({ current_password: "right-password", email: "not-an-email" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ error: "invalid_email" });
    });

    it("returns 403 forbidden for a student", async () => {
      const res = await request(app)
        .patch("/api/account/email")
        .set("Cookie", asUser(STUDENT))
        .send({ current_password: "right-password", email: "nova@x.org" });

      expect(res.status).toBe(403);
    });
  });

  describe("PATCH /api/account/username", () => {
    function studentsTable({ current = "nova_k", updateError = null } = {}) {
      const read = fakeQuery({ data: { username: current }, error: null });
      const update = fakeQuery({ data: null, error: updateError });
      const revert = fakeQuery({ data: null, error: null });
      const queue = [read, update, revert];
      useTables({});
      const fallback = adminSupabase.from.getMockImplementation();
      adminSupabase.from.mockImplementation((table) =>
        table === "students" ? queue.shift() : fallback(table)
      );
      return { read, update, revert };
    }

    it("changes the student's username and their login together", async () => {
      const { update } = studentsTable();

      const res = await request(app)
        .patch("/api/account/username")
        .set("Cookie", asUser(STUDENT))
        .send({ current_password: "right-password", username: " Nova_Sings " });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ username: "nova_sings" });
      expect(update.update).toHaveBeenCalledWith({ username: "nova_sings" });
      expect(adminSupabase.auth.admin.updateUserById).toHaveBeenCalledWith(
        STUDENT.id,
        { email: "nova_sings@students.beatbound.app", email_confirm: true }
      );
    });

    it("returns 409 username_taken when another student has it", async () => {
      studentsTable({ updateError: { code: "23505", message: "duplicate" } });

      const res = await request(app)
        .patch("/api/account/username")
        .set("Cookie", asUser(STUDENT))
        .send({ current_password: "right-password", username: "mia_k" });

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ error: "username_taken" });
      expect(adminSupabase.auth.admin.updateUserById).not.toHaveBeenCalled();
    });

    it("puts the old username back if the login can't be changed", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { revert } = studentsTable();
      adminSupabase.auth.admin.updateUserById.mockResolvedValue({
        data: null,
        error: { message: "upstream down" }
      });

      const res = await request(app)
        .patch("/api/account/username")
        .set("Cookie", asUser(STUDENT))
        .send({ current_password: "right-password", username: "nova_sings" });

      expect(res.status).toBe(500);
      expect(revert.update).toHaveBeenCalledWith({ username: "nova_k" });
    });

    it.each(["ab", "has space", "way_too_long_username_123"])(
      "returns 400 invalid_username for %s",
      async (username) => {
        const res = await request(app)
          .patch("/api/account/username")
          .set("Cookie", asUser(STUDENT))
          .send({ current_password: "right-password", username });

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ error: "invalid_username" });
        expect(signIn).not.toHaveBeenCalled();
      }
    );

    it("returns 401 wrong_password for a wrong current password", async () => {
      const res = await request(app)
        .patch("/api/account/username")
        .set("Cookie", asUser(STUDENT))
        .send({ current_password: "nope", username: "nova_sings" });

      expect(res.status).toBe(401);
    });

    it("returns 403 forbidden for a teacher", async () => {
      const res = await request(app)
        .patch("/api/account/username")
        .set("Cookie", asUser(TEACHER))
        .send({ current_password: "right-password", username: "samira" });

      expect(res.status).toBe(403);
    });
  });
});
