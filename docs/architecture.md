# beatBound architecture

This page shows where each part of the TE4 architecture is implemented in the code. The TE4 diagrams below are the design from that phase. Where the built app differs from them (hosting, framework, modules that were cut), the [differences](#differences-from-the-te4-design) section lists each change.

## Repository layout

The repository is an npm workspaces monorepo (`"workspaces": ["packages/*"]` in the root `package.json`).

| Path                  | What it holds                                                                                                                                                                                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/` (root)            | Workspace `package.json` (`npm test`, `npm run lint` run both packages), `.nvmrc` (Node 22), `.prettierrc`, the CI workflow (`.github/workflows/ci-testing.yml`), `README.md`, `TESTING.md` and the SRD (`beatBound_SRD.md`). `audio-demo/` is the earlier pitch-detection proof of concept (SRD 5.4). |
| `packages/frontend`   | React 19 + Vite + TypeScript single-page app (React Router). Unit and UI tests (Vitest) sit next to the source; Playwright E2E tests are in `e2e/`. `vercel.json` sends `/api/*` to the backend.                                                                                                       |
| `packages/backend`    | Express 5 REST API (ES modules): `src/routes`, `src/middleware`, `src/services`, `src/db`, plus unit and system tests in `test/`.                                                                                                                                                                      |
| `supabase/migrations` | The PostgreSQL schema: tables, Row Level Security policies and the SQL functions that do the battle and progress writes, applied with `npx supabase db push`. `supabase/seed.sql` holds the seed data.                                                                                                 |
| `design`              | Design images: `TE4/` (architecture and high-level design), `umls/` (class and use-case diagrams, see [class-diagram.md](class-diagram.md)) and `wireframes/` (mockups).                                                                                                                               |
| `docs`                | Project docs: this page, [class-diagram.md](class-diagram.md), [mvp-gameplay.md](mvp-gameplay.md), [supabase-setup.md](supabase-setup.md), [music.md](music.md), [art-credits.md](art-credits.md) and `archive/`.                                                                                      |

## TE4 diagrams

### Layered client-server architecture

![beatBound layered client-server architecture (TE4)](<../design/TE4/beatBound_architecture(TE4).png>)

### High-level design

![beatBound high-level design (TE4)](<../design/TE4/beatBound_high_level_design(TE4).png>)

## Request path

A request passes through the same layers as in the TE4 diagram:

```text
Browser (React page)
  → src/api/client.ts            apiFetch(): fetch with credentials: "include"; on a 401, one refresh and retry
  → /api/* (Vite proxy locally, vercel.json rewrite in production)
  → src/app.js                   CORS, JSON body, cookie parser, then a router per /api/<area>
  → src/routes/*.routes.js       requireAuth → requireRole → validate input → shape the JSON response
  → src/services/*.service.js    business rules; the only code allowed to use adminSupabase
  → src/db/supabase.js           supabase-js clients (user-scoped, auth, admin)
  → Supabase                     Auth (passwords, JWTs) and PostgreSQL (RLS, SQL functions)
```

Errors anywhere in the backend are thrown as `AppError` (`src/errors.js`); the error handler turns them into `{ error, message }` with the right status, and the frontend's `ApiError` carries that `status` and `code` back to the page.

## TE4 modules and their code

### 1. Presentation layer (client)

| TE4 module            | Implemented in                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UI pages & components | `packages/frontend/src/pages/`: `Welcome`, `Login`, `Signup`, `Tutorial`, `Home` (loads `/api/auth/me` and picks the role portal), `StudentHome`, `QuestMap` (level map), `BattleArena` (battle screen), `StudentLeaderboards`, `TeacherPortal`, `ParentPortal`, `AccountSettings`. Shared parts are in `src/components/`; routes are in `src/App.tsx`.                                                            |
| Game rules (client)   | `src/game/`: `rhythm.ts` (tap grading), `rounds.ts` (seeded per-round notes, tempos and patterns), `monsters.ts`, `cosmetics.ts` (levels from XP, avatar and title unlocks).                                                                                                                                                                                                                                       |
| API client            | `src/api/client.ts` (`apiFetch`, `ApiError`) and `src/auth/api.ts` (sign-up, login, `me`, logout). Tokens are never handled in JavaScript: they are httpOnly cookies, sent with `credentials: "include"`.                                                                                                                                                                                                          |
| Audio engine          | `src/audio/`: `microphone.ts` (getUserMedia + Pitchy pitch detection, room-noise gate, held-note capture), `pitch.ts` (note names, cents, any-octave matching), `tones.ts` (Web Audio reference notes and metronome clicks), `music.ts` and `sfx.ts` (background music and effects from `public/music` and `public/sfx`). Audio never leaves the browser; only the round's accuracy and score are sent to the API. |

### 2. API layer (Express)

| TE4 module      | Implemented in                                                                                                                                                                                                                                                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes          | `packages/backend/src/app.js` mounts `src/routes/`: `auth`, `classrooms`, `levels`, `battles`, `reports`, `leaderboards`, `parents`, `characters`, `account` (all under `/api/...`). `src/server.js` only calls `app.listen` (port 4000), so tests can import `app` directly.                                                      |
| Auth middleware | `src/middleware/auth.js`: `requireAuth` reads the `bb_access` cookie (or a Bearer header), verifies it with Supabase Auth through `auth.service.js` (401 otherwise) and attaches `req.user` and a user-scoped `req.supabase` client; `requireRole(...)` returns 403 for other roles. Cookie settings are in `src/auth.cookies.js`. |
| Controllers     | Not a separate folder: each route handler validates the input, calls a service (or reads through `req.supabase`, so RLS applies) and shapes the JSON response.                                                                                                                                                                     |

### 3. Service layer (business logic)

| TE4 service        | Implemented in                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AuthService        | `auth.service.js`: sign-up per role (with undo if the profile can't be created), login (student username → internal email), refresh, logout, `userFromToken`.                              |
| ClassroomService   | `classrooms.service.js`: create (class code made in the database), roster, join by code, a student's class, delete, and the 30-day purge of archived classes.                              |
| BattleService      | `battles.service.js`: start, submit turn and pause/resume/abandon through SQL functions; the parent's daily time limit (`time_limit_reached`).                                             |
| ProgressService    | `levels.service.js` (quest map progress, level attempts) and `characters.service.js` (level, XP, avatar and title). XP and unlocks are written by the battle SQL functions.                |
| ReportService      | `reports.service.js` (student, teacher and class reports, challenges needing support) and `studentStats.service.js` (current world, minutes this week, pitch/rhythm accuracy, needs help). |
| LeaderboardService | `leaderboards.service.js`: class and global rankings, computed on read.                                                                                                                    |
| SettingsService    | `parents.service.js` (link and unlink children, `game_settings` such as the daily limit) and `account.service.js` (password, email and username changes).                                  |
| FriendService      | Not built (cut from the MVP).                                                                                                                                                              |

### 4. Data access and external systems

| TE4 module          | Implemented in                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repositories        | `src/db/supabase.js` creates the three supabase-js clients: `adminSupabase` (secret key, bypasses RLS, imported only in `src/services/`), `createUserClient(token)` (the user's JWT, so RLS applies) and `newAuthClient()` (sign-in). There is no separate repository module per table: services and routes query with these clients, and multi-step writes are SQL functions called with `rpc`. |
| Supabase Auth       | Accounts, bcrypt password hashing and JWTs (used by `auth.service.js` and `account.service.js`).                                                                                                                                                                                                                                                                                                 |
| Supabase PostgreSQL | `supabase/migrations/`: tables, RLS policies and SQL functions such as `create_classroom`, `start_battle`, `submit_battle_turn`, `set_battle_status`, `record_level_attempt` and `link_parent_to_student`. See SRD 5.2.                                                                                                                                                                          |

## Differences from the TE4 design

- **Framework:** the client is React + Vite, not Next.js.
- **Hosting:** both packages are on Vercel (two projects), not Vercel + Render. The frontend's `vercel.json` rewrites `/api/*` to the backend, so the login cookies stay first-party. Live app: https://beat-bound-nu.vercel.app.
- **Controllers and repositories** are folded into the route handlers and `src/db/supabase.js` (see above).
- **Not built:** friends (`/api/friends`), the email service, Supabase Storage (sprites and sounds are static files in `packages/frontend/public/`) and scheduled jobs. Instead of a nightly job, the daily play time is counted from today's battles, and archived classes are purged before classroom lists are shown.
- **Routes:** `/api/challenges` became `/api/levels`; `/api/characters` and `/api/account` were added. The full list is in SRD 5.1.
