# Testing beatBound

beatBound has **382 automated tests** in 45 files: 219 in the backend (18 files) and 163 in the frontend (27 files). They need no database, no `.env` file and no network, and they run on every pull request to `main` (GitHub Actions, `.github/workflows/ci-testing.yml`) together with ESLint, Prettier and the frontend build. Two Playwright end-to-end tests run separately ([below](#end-to-end-tests-playwright)); they are not part of `npm test` or the counts above.

## Tools

| Tool                                                                                                                                                                                                | Used for                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [Vitest](https://vitest.dev/)                                                                                                                                                                       | Test runner and test doubles (`vi.fn`, `vi.mock`, `vi.stubGlobal`) for every level, in both packages                          |
| [Supertest](https://github.com/ladjs/supertest)                                                                                                                                                     | Backend system tests: real HTTP requests to the Express `app` (`src/app.js`) without opening a port                           |
| [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) + [user-event](https://testing-library.com/docs/user-event/intro/) + [jsdom](https://github.com/jsdom/jsdom) | Frontend UI tests: render pages in a simulated browser, find elements by role, label and text, and type and click like a user |
| [jest-dom](https://github.com/testing-library/jest-dom)                                                                                                                                             | Readable DOM assertions such as `toBeInTheDocument()` (loaded in `packages/frontend/src/test/setup.ts`)                       |
| [Playwright](https://playwright.dev/)                                                                                                                                                               | End-to-end tests: real Chromium against the Vite dev server, with every `/api` call answered by `page.route`                  |

## Running tests

Requires Node.js 22.22+. From the repository root:

```bash
npm install            # once, installs both workspaces
npm test               # backend tests, then frontend tests
npm test -w backend    # one workspace
npm test -w frontend
npm run test:watch -w frontend   # re-run on save
```

Before a pull request, also run `npm run lint` and `npm run -w frontend build` (CLAUDE.md). The test settings live in `packages/backend/vitest.config.js` (Node, `test/**/*.test.js`) and `packages/frontend/vitest.config.ts` (jsdom, `src/**/*.test.{ts,tsx}`).

## Testing levels

| Level  | What it checks                                                                                                                               | Where                                                                          | Tests |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----- |
| TDD    | A feature built test-first (red → green → refactor), written up [below](#tdd-pitch-grading-utilities)                                        | `frontend/src/audio/pitch.test.ts`                                             | 43    |
| Unit   | One function, hook or module on its own, with what it calls replaced                                                                         | `backend/test/unit/`, `frontend/src/{api,audio,auth,game,hooks,portals}/`      | 102   |
| System | A whole feature through the real HTTP stack: Express app → `requireAuth`/`requireRole` → route checks → service, with only Supabase replaced | `backend/test/system/`                                                         | 186   |
| UI     | A user story through real React pages, driven only through what the user sees                                                                | `frontend/src/pages/`, `frontend/src/components/`, `frontend/src/App.test.tsx` | 51    |

### Backend (219)

The system tests share one Supabase test double, `backend/test/helpers/fakeSupabase.js`: fake tokens (`teacher-token`, `student-token`, `parent-token`) stand for a teacher, a student and a parent, `fakeQuery(result)` stands for a query, and each test sets the rows or `rpc` result it needs.

| File                                      | Covers                                                                                                                                                                                                                                          | Tests |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `test/system/parents.system.test.js`      | Linking one or more children by code, listing them, a child's report and settings, the daily limit (`PATCH /api/parents/settings`), unlinking (`DELETE /api/parents/children/:id`, settings reset after the last parent), 400/401/403/404 cases | 51    |
| `test/system/classrooms.system.test.js`   | Create and list classes (with the 30-day purge first), archive/restore, delete an archived class (409 while active), a student's class (`GET/PATCH /api/classrooms/mine`: archived, deleted, joining a new class)                               | 31    |
| `test/system/reports.system.test.js`      | Student report, a teacher's view of a student and a class (totals worked out live), per-student teacher stats (current world, last played, minutes this week, pitch/rhythm accuracy, needs help), challenges needing support                    | 27    |
| `test/system/battles.system.test.js`      | Submitting a battle turn: arguments to `submit_battle_turn`, boundary values, invalid bodies and ids without a database call, 404/409/500, role checks                                                                                          | 22    |
| `test/system/account.system.test.js`      | Settings: account read (email, or username + daily limit + minutes today), password, email and username changes, each checked against the current password; taken email/username, rollback when the login can't change                          | 21    |
| `test/system/leaderboards.system.test.js` | Class leaderboard (XP, then accuracy, shared ranks, `is_me`), global leaderboard (active classes by average XP, no student data), access rules                                                                                                  | 18    |
| `test/system/characters.system.test.js`   | Level, XP, avatar and title; saving only unlocked looks                                                                                                                                                                                         | 8     |
| `test/system/auth.system.test.js`         | Logout revokes only this session and always clears both cookies                                                                                                                                                                                 | 6     |
| `test/system/health.test.js`              | The app loads with fake env vars; `GET /api/health`; JSON 404                                                                                                                                                                                   | 2     |
| `test/unit/studentStats.test.js`          | Current world, worlds cleared, pitch vs rhythm accuracy, needs-help rule, minutes this week, last played                                                                                                                                        | 7     |
| `test/unit/deployment.test.js`            | Allowed frontend origins, cookie settings per environment, the Vercel `/api` rewrite before the app fallback                                                                                                                                    | 6     |
| `test/unit/requireAuth.test.js`           | Token from the cookie or a Bearer header, 401 without one, the user and a user-scoped client attached                                                                                                                                           | 5     |
| `test/unit/requireRole.test.js`           | Allowed roles pass, 403 otherwise                                                                                                                                                                                                               | 4     |
| `test/unit/errorHandler.test.js`          | `AppError` → `{ error, message }`; unknown errors → 500 without details                                                                                                                                                                         | 4     |
| `test/unit/battleTime.test.js`            | Played minutes for the daily limit                                                                                                                                                                                                              | 3     |
| `test/unit/signupValidation.test.js`      | The 30-character name limit before an account is created                                                                                                                                                                                        | 3     |
| `test/unit/challengeStats.test.js`        | Attempts, pass rate and accuracy per challenge, hardest first                                                                                                                                                                                   | 1     |

### Frontend (163)

UI tests replace `fetch` with a fake backend (`frontend/src/test/fakeApi.ts`) that answers only the calls a test expects; any other request fails the test.

| File                                     | Covers                                                                                                                           | Tests |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `src/audio/pitch.test.ts`                | TDD module: note names, cents sharp/flat, the ±50-cent rule, any-octave matching, silent readings                                | 43    |
| `src/game/rounds.test.ts`                | Seeded per-round notes, sequences, tempos and rhythm patterns (refresh-safe, every option used once per cycle)                   | 12    |
| `src/auth/fields.test.ts`                | Login and sign-up field checks (class code, username, password, email)                                                           | 11    |
| `src/audio/microphone.test.ts`           | Pitch detection on generated tones, silence and noise; the room-noise gate; held-note grading                                    | 10    |
| `src/auth/api.test.ts`                   | API errors → the right field message; request bodies                                                                             | 10    |
| `src/game/rhythm.test.ts`                | Tap grading: on-beat, early/late, missed beats, count-in taps ignored, mashing costs points                                      | 9     |
| `src/audio/music.test.ts`                | Music on phones: waits for a tap, retries after the browser refuses, restarts after the app was in the background                | 4     |
| `src/api/client.test.ts`                 | API base URL and session refresh                                                                                                 | 3     |
| `src/game/cosmetics.test.ts`             | Levels from XP and what each level unlocks                                                                                       | 3     |
| `src/portals/classDeletion.test.ts`      | Auto-delete date and days left for an archived class                                                                             | 3     |
| `src/portals/studentStats.test.ts`       | "Today" / "3 days ago" and accuracy labels                                                                                       | 3     |
| `src/hooks/useHideOnScroll.test.tsx`     | The phone top bar hides on scrolling down and returns on scrolling up                                                            | 1     |
| `src/pages/StudentHome.test.tsx`         | Dashboard XP, worlds and class; class ended / deleted notes and joining a new class; profile menu                                | 10    |
| `src/pages/BattleArena.test.tsx`         | Starting, restoring and resuming a battle; reference notes and retries; note sequences; the finishing blow, summary and level-up | 6     |
| `src/pages/AccountSettings.test.tsx`     | Settings for a teacher (email), a parent (password checks) and a student (username, help note, today's limit)                    | 4     |
| `src/pages/Login.ui.test.tsx`            | Teacher and student log in and see their own pages; wrong password; empty form                                                   | 4     |
| `src/pages/ParentPortal.test.tsx`        | Daily limit, adding a second child, unlinking with a confirm step, the empty state after the last child                          | 4     |
| `src/pages/Signup.test.tsx`              | Server errors send the student back to the right step; the one-time tutorial                                                     | 4     |
| `src/pages/TeacherPortal.test.tsx`       | Reports with "Students at a glance"; archive with a confirm step, restore, delete with a warning                                 | 4     |
| `src/pages/Home.ui.test.tsx`             | Logged-out visitors go to the welcome page; class-code checks during sign-up                                                     | 3     |
| `src/pages/Tutorial.test.tsx`            | Sound check, denied microphone help, skipping                                                                                    | 3     |
| `src/pages/StudentLeaderboards.test.tsx` | Class and global ranks; the message for a student without a class                                                                | 2     |
| `src/components/AppHeader.test.tsx`      | Role tabs, current tab, profile menu and log out                                                                                 | 2     |
| `src/components/MusicToggle.test.tsx`    | Mute, volume, song choice and sound-effect settings are remembered                                                               | 2     |
| `src/components/LookPicker.test.tsx`     | Only unlocked avatars and titles can be chosen                                                                                   | 1     |
| `src/pages/QuestMap.test.tsx`            | Completed, available and locked worlds                                                                                           | 1     |
| `src/App.test.tsx`                       | Unknown addresses go to the welcome page                                                                                         | 1     |

## End-to-end tests (Playwright)

Two happy-path tests in `packages/frontend/e2e/happy-path.spec.ts` drive the real frontend in Chromium, the way a user would (labels, buttons and links):

| Test    | Steps                                                                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Student | Log in → dashboard → quest map (one world open, one locked) → start the World 1 battle → play one rhythm round (count-in, tap) → the turn is sent → the result screen with XP |
| Teacher | Log in → dashboard with the classroom → Classes tab → the roster with each student's world and the needs-help flag                                                            |

Run them from the repository root (the first time, download the browser with `npx -w frontend playwright install chromium`):

```bash
npm run -w frontend e2e
```

`packages/frontend/playwright.config.ts` starts the Vite dev server on port 3000 (or reuses one that is already running) and runs the tests in Chromium. They take about 15 seconds.

**What is mocked:** every request to `/api/*`. A small helper in the spec answers each `METHOD /api/path` the page calls (login, `/api/auth/me`, levels, reports, classroom, character, battle start and turn; for the teacher, classrooms, the class report and the global leaderboard) with canned JSON, and records any other `/api` request, which fails the test. No backend, Supabase project, `.env` file or test account is used, so nothing is written anywhere. The browser, React app, routing, rendering, the rhythm round's Web Audio timing and tap grading are all real. The student test uses a rhythm world because pitch worlds need a microphone.

**CI:** `.github/workflows/ci-testing.yml` installs Chromium and runs `npm run -w frontend e2e` after `npm test`. The tests passed 10 out of 10 runs in a row locally (`--repeat-each=5`), and CI retries a failed test once.

## TDD: pitch grading utilities

_The write-up below is from TE7, when `pitch.test.ts` had 29 tests. It has grown to 43 since (any-octave matching and more edge cases), all still passing._

### Requirement

US-01's pitch challenges need to grade a sung note. The audio demo can detect a frequency, but nothing compared it with a target note. The rule we built with TDD, in `packages/frontend/src/audio/pitch.ts`:

> Given the frequency the microphone detected, name the nearest note, say how many **cents** sharp (+) or flat (−) the student is compared with the target note, and decide whether it counts as a **match**: within ±50 cents by default (half a semitone), or a custom tolerance. Silence or a bad reading (0, negative, NaN, Infinity) never counts as a match.

Each step is its own commit on the `te7-testing` branch, so the history shows the order:

| Step     | Commit                                                                    | `npm test` result                 |
| -------- | ------------------------------------------------------------------------- | --------------------------------- |
| Red      | `b93ea83` – _TE7 TDD (red): failing tests for pitch note/cents utilities_ | **29 failed**, exit code 1        |
| Green    | `422afe7` – _TE7 TDD (green): implement pitch note/cents utilities_       | 29 passed                         |
| Refactor | `4ee883b` – _TE7 TDD (refactor): tidy pitch utilities, tests unchanged_   | 29 passed (test file not changed) |

To see each step: `git show b93ea83`, `git show 422afe7`, `git show 4ee883b`.

### 1. Red: the failing tests

We wrote `pitch.test.ts` first: 29 cases across four functions. `pitch.ts` had only the function signatures, each throwing `not implemented`, so the tests compiled and failed on their assertions rather than on a missing file. A few of the tests:

```ts
it("maps 440 Hz to A4 (MIDI 69)", () => {
  expect(frequencyToMidi(440)).toBe(A4);
});

it("is positive when the student is sharp", () => {
  expect(centsOff(445, A4)).toBeCloseTo(19.56, 2);
});

it("rejects the right note sung in the wrong octave", () => {
  expect(isOnPitch(880, A4)).toBe(false);
});

it.each(silentReadings)("never matches a silent reading (%s Hz)", (hz) => {
  expect(isOnPitch(hz, A4)).toBe(false);
});
```

Output of `npm test` at the Red commit (shortened):

```text
 ❯ src/audio/pitch.test.ts (29 tests | 29 failed) 8ms
     × maps 440 Hz to A4 (MIDI 69) 3ms
     × returns a fractional MIDI number between notes 0ms
     ...
     × never matches a silent reading (Infinity Hz) 0ms

 FAIL  src/audio/pitch.test.ts > frequencyToMidi > maps 440 Hz to A4 (MIDI 69)
Error: frequencyToMidi is not implemented yet
 ❯ frequencyToMidi src/audio/pitch.ts:5:9

 Test Files  1 failed | 1 passed (2)
      Tests  29 failed | 1 passed (30)

npm error Lifecycle script `test` failed with error:
npm error code 1
npm error workspace frontend@1.0.0
```

### 2. Green: the smallest code that passes

The simplest formulas that satisfy the tests (equal temperament, A4 = 440 Hz). The silence check is copied into two functions and the numbers are typed in directly, and we left that for the refactor step:

```ts
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function frequencyToMidi(hz: number): number | null {
  if (!Number.isFinite(hz) || hz <= 0) return null;
  return 69 + 12 * Math.log2(hz / 440);
}

export function noteName(midi: number): string {
  const n = Math.round(midi);
  return NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
}

export function centsOff(hz: number, targetMidi: number): number | null {
  if (!Number.isFinite(hz) || hz <= 0) return null;
  const targetHz = 440 * Math.pow(2, (targetMidi - 69) / 12);
  return 1200 * Math.log2(hz / targetHz);
}

export function isOnPitch(
  hz: number,
  targetMidi: number,
  toleranceCents = 50
): boolean {
  const cents = centsOff(hz, targetMidi);
  if (cents === null) return false;
  return Math.abs(cents) <= toleranceCents;
}
```

Result: `✓ src/audio/pitch.test.ts (29 tests)`.

### 3. Refactor: clean up with the tests still green

The test file was not touched in this step. Changes to `pitch.ts`:

- **Named constants** `A4_MIDI`, `A4_HZ`, `SEMITONES_PER_OCTAVE`, `CENTS_PER_SEMITONE` replace the magic numbers 69, 440, 12 and 1200.
- **Removed duplication:** one `isAudible(hz)` helper replaces the two copied silence checks.
- **One formula:** `centsOff` now reuses `frequencyToMidi`, so `cents = (midi − targetMidi) × 100` and the log formula lives in only one place.
- **Shared setting:** exported `DEFAULT_TOLERANCE_CENTS = 50`, so the game logic can use the same value instead of a second `50`.
- Added doc comments on each export.

```ts
export function centsOff(hz: number, targetMidi: number): number | null {
  const midi = frequencyToMidi(hz);
  if (midi === null) return null;
  return (midi - targetMidi) * CENTS_PER_SEMITONE;
}
```

Result: still `✓ src/audio/pitch.test.ts (29 tests)`, plus frontend lint and `tsc -b` clean.

## External services, environment and test data

None are needed:

- **Supabase is never contacted.** Backend tests replace `src/db/supabase.js` (or the services that use it) with `vi.mock` test doubles.
- **No `.env` file.** `src/db/supabase.js` throws if its env vars are missing, so `packages/backend/vitest.config.js` sets fake values (`SUPABASE_URL=http://supabase.test`, test-only keys). They override any real keys in your shell, so a test can't reach a real project by accident.
- **No network.** UI tests stub `fetch` with `vi.stubGlobal`; any request the test didn't expect fails the test. Vitest restores the real `fetch` after each test (`unstubGlobals: true`).
- **No seed data or test database.** Each test builds the few rows it needs (a teacher, a student, a classroom, a battle result) in the test file or in the shared doubles.

## Limitations and future tests

- **Database rules aren't tested.** The RLS policies and SQL functions (`create_classroom`, `record_level_attempt`, `start_battle`, `submit_battle_turn`, `set_battle_status`, `link_parent_to_student`) run only in Postgres, and the tests mock them. The system tests prove the API sends the right arguments and handles each error, not that the SQL computes damage, XP or unlocks correctly. Future: run them against a local Supabase (`npx supabase start`) or write pgTAP tests.
- **End-to-end tests mock the API.** The Playwright tests run a real browser but answer every `/api` call themselves, so the httpOnly cookie flow and the frontend and backend together are only checked by `credentials: "include"`, the backend tests and manual checks on the deployed site. Future: run Playwright against the backend and a local Supabase (`npx supabase start`).
- **Audio input isn't tested.** The pitch math is covered, but not microphone capture or pitch detection. Future: feed fake audio streams (recorded or generated tones) into the detector.
- **Not every endpoint has a system test yet:** sign-up/login/refresh, the classroom roster (covered indirectly by the class report and leaderboards), levels, and battle start/pause/resume/abandon/history. The battle screen's UI tests cover the frontend side of those flows, and the same `fakeSupabase.js` helper can cover the routes.
- **CI runs the tests**, but not against a real database (the E2E tests use a real browser with a mocked API); the database functions were checked by hand on a local PostgreSQL copy of all migrations when they changed.
