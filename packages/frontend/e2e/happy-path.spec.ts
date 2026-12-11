import { expect, test, type Page } from "@playwright/test";

// Happy-path end-to-end tests: a real browser runs the real frontend (Vite
// dev server), and every /api request is answered here with page.route.
// No backend, Supabase project or test account is used.

type Json = Record<string, unknown>;
type Routes = Record<string, Json>;

/**
 * Answers each "METHOD /api/path" in routes with status 200 and that JSON.
 * Any other /api request gets a 404 and is recorded, so the test can check
 * that the page asked for nothing unexpected.
 */
async function mockApi(page: Page, routes: Routes) {
  const unexpected: string[] = [];
  const sent: { key: string; body: unknown }[] = [];
  await page.route(
    (url) => url.pathname.startsWith("/api/"),
    async (route) => {
      const request = route.request();
      const key = `${request.method()} ${new URL(request.url()).pathname}`;
      sent.push({ key, body: request.postDataJSON() });
      const body = routes[key];
      if (!body) {
        unexpected.push(key);
        await route.fulfill({
          status: 404,
          json: { error: "not_found", message: `No mock for ${key}` }
        });
        return;
      }
      await route.fulfill({ status: 200, json: body });
    }
  );
  return { unexpected, sent };
}

const student = { id: "u-student", role: "STUDENT", displayName: "Nova K." };
const character = { level: 1, xp: 0, avatar: "pip", title: "newcomer" };

// World 1 is a short, fast rhythm quest so one round finishes in about 2 s.
const world1 = {
  challenge_id: 1,
  type: "RHYTHM",
  title: "Beat Meadow",
  description: "Tap two quick beats.",
  level_number: 1,
  difficulty: 1,
  unlock_level: 1,
  xp_reward: 50,
  round_count: 1,
  is_boss: false
};
const world2 = {
  ...world1,
  challenge_id: 2,
  type: "PITCH",
  title: "Note Forest",
  description: "Sing a single note.",
  level_number: 2,
  unlock_level: 2
};
const progress = {
  unlocked: true,
  completed: false,
  best_score: 0,
  best_accuracy: 0,
  attempts: 0
};

const battle = {
  battle_id: 42,
  status: "ACTIVE",
  outcome: null,
  level_number: 1,
  challenge_type: "RHYTHM",
  round_limit: 1,
  enemy: {
    enemy_id: 1,
    name: "Off-Key Toad",
    max_health: 10,
    attack_power: 5,
    sprite_url: null
  },
  player_health: 100,
  player_max_health: 100,
  enemy_health: 10,
  score: 0,
  accuracy: 0,
  turns: 0
};

const studentRoutes: Routes = {
  "POST /api/auth/login": { user: student },
  "GET /api/auth/me": { user: student },
  "GET /api/characters/me": { character },
  "GET /api/levels": {
    character,
    levels: [
      { ...world1, ...progress },
      { ...world2, ...progress, unlocked: false }
    ]
  },
  "GET /api/reports/me": {
    report: {
      total_score: 0,
      battles_played: 0,
      battles_won: 0,
      average_accuracy: 0
    },
    levels: [],
    struggling: []
  },
  "GET /api/classrooms/mine": {
    classroom: {
      class_id: 7,
      name: "Rhythm Explorers",
      teacher_name: "Ms. Samira",
      is_active: true,
      parent_link_code: "PARENT23"
    }
  },
  "GET /api/levels/1": {
    ...world1,
    config: { beat_pattern: [0, 250], tempo_bpm: 240, timing_window_ms: 200 }
  },
  "GET /api/battles/current": { battle: null },
  "POST /api/battles": { battle },
  "POST /api/battles/42/turns": {
    battle: {
      ...battle,
      status: "COMPLETED",
      outcome: "WON",
      enemy_health: 0,
      score: 9,
      accuracy: 90,
      turns: 1
    },
    turn: { player_damage: 10, enemy_damage: 0 },
    outcome: "WON",
    level_result: {
      passed: true,
      first_clear: true,
      xp_gained: 50,
      xp: 50,
      level: 1,
      newly_unlocked: []
    }
  }
};

test("student logs in, opens the quest map, plays a battle and sees the result", async ({
  page
}) => {
  const api = await mockApi(page, studentRoutes);

  // Log in.
  await page.goto("/login/student");
  await page.getByLabel("Username").fill("nova");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(
    page.getByRole("heading", { name: /make music, Nova!/ })
  ).toBeVisible();

  // The level map.
  await page.getByRole("link", { name: "View quest map" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose your next quest" })
  ).toBeVisible();
  const worlds = page.getByRole("list", { name: "Music worlds" });
  await expect(
    worlds.getByRole("heading", { name: "Beat Meadow" })
  ).toBeVisible();
  await expect(worlds.getByText("Reach level 2")).toBeVisible();

  // Start the battle.
  await page.getByRole("link", { name: "Start quest" }).click();
  await expect(
    page.getByRole("heading", { name: "Beat Meadow" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Start battle" }).click();
  await expect(
    page.getByRole("progressbar", { name: "You health" })
  ).toHaveAttribute("aria-valuenow", "100");

  // Play one rhythm round: the count-in starts, the student taps, and the
  // round is graded and sent when the pattern ends.
  await page.getByRole("button", { name: "Start round" }).click();
  await page.getByRole("button", { name: "TAP" }).click();

  // The result screen.
  await expect(
    page.getByRole("heading", { name: "You defeated the Off-Key Toad!" })
  ).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText("+50 XP")).toBeVisible();
  await expect(page.getByText("90%")).toBeVisible();

  const turn = api.sent.find(
    (call) => call.key === "POST /api/battles/42/turns"
  );
  expect(turn?.body).toEqual({
    accuracy: expect.any(Number),
    score: expect.any(Number)
  });
  expect(api.sent.map((call) => call.key)).toContain("POST /api/battles");
  expect(api.unexpected).toEqual([]);
});

const teacher = { id: "u-teacher", role: "TEACHER", displayName: "Ms. Samira" };

const rosterStudent = {
  username: "nova",
  level: 2,
  xp: 100,
  total_score: 700,
  battles_played: 4,
  battles_won: 2,
  worlds_cleared: 1,
  last_played_at: null,
  minutes_this_week: 18,
  pitch_accuracy: 90,
  rhythm_accuracy: 58,
  current_world_attempts: 1,
  needs_help: false
};

const teacherRoutes: Routes = {
  "POST /api/auth/login": { user: teacher },
  "GET /api/auth/me": { user: teacher },
  "GET /api/classrooms": {
    classrooms: [
      {
        class_id: 7,
        name: "Rhythm Explorers",
        class_code: "K7MP2Q",
        is_active: true
      }
    ]
  },
  "GET /api/reports/classrooms/7": {
    classroom: { class_id: 7, name: "Rhythm Explorers" },
    report: {
      average_score: 600,
      average_xp: 100,
      average_accuracy: 74,
      total_battles_won: 3,
      updated_at: null
    },
    student_count: 2,
    students: [
      {
        ...rosterStudent,
        user_id: "s-1",
        display_name: "Nova K.",
        average_accuracy: 77,
        current_world: { level_number: 2, title: "Note Forest" }
      },
      {
        ...rosterStudent,
        user_id: "s-2",
        username: "leo",
        display_name: "Leo M.",
        average_accuracy: 71,
        current_world: { level_number: 3, title: "Echo Caves" },
        current_world_attempts: 4,
        needs_help: true
      }
    ]
  },
  "GET /api/leaderboards/global": { leaderboard: [] }
};

test("teacher logs in, sees classrooms and opens the roster", async ({
  page
}) => {
  const api = await mockApi(page, teacherRoutes);

  await page.goto("/login/teacher");
  await page.getByLabel("Email").fill("samira@example.com");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();

  // Dashboard: the teacher's classrooms.
  await expect(
    page.getByRole("heading", { name: "Welcome, Ms. Samira" })
  ).toBeVisible();
  await expect(page.getByText("Rhythm Explorers")).toBeVisible();
  await expect(page.getByText("2 students")).toBeVisible();

  // Classes tab: the roster of each classroom.
  await page.getByRole("link", { name: "Classes" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Manage classrooms" })
  ).toBeVisible();
  const roster = page.locator(".portal-roster");
  await expect(roster.getByRole("listitem")).toHaveCount(2);
  await expect(roster).toContainText("Nova K.");
  await expect(roster).toContainText("World 2");
  await expect(roster).toContainText("Leo M.");
  await expect(roster).toContainText("Needs help");
  expect(api.unexpected).toEqual([]);
});
