import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../../src/app.js";
import { adminSupabase } from "../../src/db/supabase.js";
import {
  fakeQuery,
  resetFakeSupabase,
  STUDENT,
  TEACHER
} from "../helpers/fakeSupabase.js";

// System tests for XP unlocks: avatars and leaderboard titles unlocked by
// character level. Only the Supabase client is a test double.
vi.mock("../../src/db/supabase.js", () => import("../helpers/fakeSupabase.js"));

const asUser = (user) => `bb_access=${user.token}`;

function useCharacter(row) {
  const fallback = adminSupabase.from.getMockImplementation();
  const characters = fakeQuery(
    { data: null, error: null },
    { data: row, error: null }
  );
  adminSupabase.from.mockImplementation((table) =>
    table === "characters" ? characters : fallback(table)
  );
  return characters;
}

describe("characters (XP unlocks)", () => {
  beforeEach(() => {
    resetFakeSupabase();
  });

  it("returns the student's level, XP, avatar and title", async () => {
    useCharacter({ level: 3, xp: 250, avatar: "slime", title: "echo-hunter" });

    const res = await request(app)
      .get("/api/characters/me")
      .set("Cookie", asUser(STUDENT));

    expect(res.status).toBe(200);
    expect(res.body.character).toEqual({
      level: 3,
      xp: 250,
      avatar: "slime",
      title: "echo-hunter"
    });
  });

  it("falls back to the starter look before the columns exist", async () => {
    useCharacter({ level: 1, xp: 0 });

    const res = await request(app)
      .get("/api/characters/me")
      .set("Cookie", asUser(STUDENT));

    expect(res.body.character).toMatchObject({
      avatar: "pip",
      title: "newcomer"
    });
  });

  it("saves an unlocked avatar and title", async () => {
    const characters = useCharacter({
      level: 4,
      xp: 320,
      avatar: "pip",
      title: "newcomer"
    });

    const res = await request(app)
      .patch("/api/characters/me")
      .set("Cookie", asUser(STUDENT))
      .send({ avatar: "wizard", title: "rhythm-keeper", xp: 9999 });

    expect(res.status).toBe(200);
    expect(res.body.character).toMatchObject({
      avatar: "wizard",
      title: "rhythm-keeper",
      xp: 320
    });
    expect(characters.update).toHaveBeenCalledWith({
      avatar: "wizard",
      title: "rhythm-keeper"
    });
  });

  it("refuses an avatar the student's level hasn't unlocked", async () => {
    const characters = useCharacter({ level: 2, xp: 120 });

    const res = await request(app)
      .patch("/api/characters/me")
      .set("Cookie", asUser(STUDENT))
      .send({ avatar: "treant" });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: "locked" });
    expect(characters.update).not.toHaveBeenCalled();
  });

  it.each([
    ["an unknown avatar", { avatar: "dragon" }],
    ["an unknown title", { title: "king" }],
    ["no changes", {}]
  ])("returns 400 invalid_fields for %s", async (_label, body) => {
    useCharacter({ level: 7, xp: 600 });

    const res = await request(app)
      .patch("/api/characters/me")
      .set("Cookie", asUser(STUDENT))
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "invalid_fields" });
  });

  it("is only for students", async () => {
    const res = await request(app)
      .get("/api/characters/me")
      .set("Cookie", asUser(TEACHER));

    expect(res.status).toBe(403);
  });
});
