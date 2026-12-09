import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app.js";
import { adminSupabase } from "../../src/db/supabase.js";
import { resetFakeSupabase } from "../helpers/fakeSupabase.js";

vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

describe("authentication sessions", () => {
  beforeEach(() => {
    resetFakeSupabase();
  });

  it("revokes only the current session and clears both cookies", async () => {
    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", "bb_access=current-access; bb_refresh=current-refresh");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(adminSupabase.auth.admin.signOut).toHaveBeenCalledWith(
      "current-access",
      "local"
    );
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^bb_access=;/),
        expect.stringMatching(/^bb_refresh=;/)
      ])
    );
  });

  it("is idempotent when there is no session", async () => {
    const response = await request(app).post("/api/auth/logout");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
    expect(adminSupabase.auth.admin.signOut).not.toHaveBeenCalled();
  });

  it.each([401, 403, 404])(
    "treats a Supabase %s response as already logged out",
    async (status) => {
      adminSupabase.auth.admin.signOut.mockResolvedValue({ error: { status } });

      const response = await request(app)
        .post("/api/auth/logout")
        .set("Cookie", "bb_access=expired-access");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    }
  );

  it("still clears cookies when Supabase has an unexpected failure", async () => {
    adminSupabase.auth.admin.signOut.mockResolvedValue({
      error: { status: 500, message: "upstream unavailable" }
    });

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", "bb_access=current-access; bb_refresh=current-refresh");

    expect(response.status).toBe(500);
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^bb_access=;/),
        expect.stringMatching(/^bb_refresh=;/)
      ])
    );
  });
});
