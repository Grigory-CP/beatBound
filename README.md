# beatBound

A music-learning RPG for classrooms: students sing notes and tap rhythms to defeat monsters across six worlds, while teachers and parents follow their progress.

Lead Engineer: Amogh Arora; Scrum Master: Grigory Polunin; Product Owner: Edgar Olozagaste-Olea; Tester: All

Requirements: [beatBound_SRD.md](beatBound_SRD.md). Tests: [TESTING.md](TESTING.md).

- **Live app:** https://beat-bound-nu.vercel.app
- **UI prototype:** [Figma prototype](https://www.figma.com/make/18JlT3f2e0OcpgPRaQReHi/BeatBound-Interactive?t=KF3fgFpejH62BOHb-20&fullscreen=1) (password, if Figma asks for one: `maroon-steep-slaw-hatch`), last updated 12/11/2026

## Documentation

- [docs/architecture.md](docs/architecture.md): monorepo layout and where each TE4 architecture module lives in the code
- [docs/class-diagram.md](docs/class-diagram.md): class, use case and per-area UML diagrams
- [TESTING.md](TESTING.md): unit, system, UI and end-to-end tests, and how to run them
- [beatBound_SRD.md](beatBound_SRD.md): software requirements specification (user stories, API, database, traceability)
- [docs/](docs/): gameplay spec, Supabase setup, music and art credits

## What it does

- **Students** join a class with a code, then play 6 worlds of pitch and rhythm battles (bosses in Worlds 3 and 6). Singing is graded in the browser with Pitchy (any octave, ±50 cents, room-noise gate); rhythm rounds have a count-in, a metronome and tap grading. Damage follows accuracy: a 70% average defeats the monster. Clearing a world gives 100 XP; levels unlock avatars and leaderboard titles. Battles pause and resume, even after a refresh.
- **Teachers** create classes with join codes; archive, restore and delete classes (archived classes are deleted after 30 days); see each student's current world, last played, minutes this week, pitch vs rhythm accuracy and a needs-help flag; and see the challenges with the lowest pass rate and the leaderboards.
- **Parents** link one or more children with their codes, follow their progress, set a daily practice limit and unlink.
- **Everyone** has a Settings page (password; email for adults, username for students), background music and sound effects, and a layout that works on phones.

Stack: React 19 + Vite + TypeScript (`packages/frontend`), Express 5 (`packages/backend`), Supabase PostgreSQL + Auth (`supabase/migrations`). Deployed as two Vercel projects; see [Access control](#access-control-te6).

## Running locally

Prerequisites:

- **Node.js 22**, the version in `.nvmrc` (`nvm use` picks it up).
- **A Supabase project** (free tier is enough) for the database and Auth; its URL and keys go in the backend `.env`. First-time setup: [docs/supabase-setup.md](docs/supabase-setup.md).

Steps:

- Backend: `cd packages/backend`, copy `.env.example` to `.env` and fill in `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_PUBLISHABLE_KEY`, then run `npm install` and `npm run dev` to start on `:4000`.
- Frontend: `cd packages/frontend`, run `npm install`, then `npm run dev` to start on `:3000`, which proxies `/api` to `:4000`.
- Database: `npx supabase db push` from the repo root applies every migration in `supabase/migrations/` (first-time setup: [docs/supabase-setup.md](docs/supabase-setup.md)).

## Testing

382 automated tests (219 backend, 163 frontend); no database, `.env` file or network needed. From the repo root:

```bash
npm install   # once
npm test      # all backend and frontend tests (Vitest)
```

Use `npm test -w backend` or `npm test -w frontend` for one package. End-to-end tests (Playwright, real browser, every `/api` call mocked) run separately with `npm run -w frontend e2e`; see [TESTING.md › End-to-end tests](TESTING.md#end-to-end-tests-playwright).

- **TDD:** pitch grading utilities (`packages/frontend/src/audio/pitch.ts`) built red → green → refactor. The commits and test output are in [TESTING.md › TDD](TESTING.md#tdd-pitch-grading-utilities).
- **Unit:** auth middleware, error handler, form validation and API error mapping, each tested on its own.
- **System:** Supertest requests through the real Express app, middleware and services, with only Supabase mocked (teacher creates classrooms, student plays a battle turn).
- **UI:** React Testing Library + user-event drive the real app through labels and buttons (log in and see protected content, wrong password, logged-out redirect).

Tools, test files and counts, mocks and limitations: see [TESTING.md](TESTING.md).

## Access control (TE6)

This phase follows the class example for secure app access: passwords are hashed with bcrypt in Supabase Auth (never stored or sent in plain text, never in a URL); sign-in issues a signed JWT access token (short-lived) plus a refresh token; the tokens are sent as `httpOnly`, `SameSite=Lax` cookies (`Secure` in production) instead of local storage, so page JavaScript cannot read them (XSS protection). The backend also accepts `Authorization: Bearer ...`; `requireAuth` verifies the token on every protected request (401), `requireRole` checks the role (403), and Row Level Security in Postgres is a second check (each request uses a user-scoped DB client; the admin key is only used in `src/services/`). Students log in with a username (mapped to an internal email); teachers and parents use email. Sign-up and login are the only unprotected auth routes.

In production the frontend and backend are two Vercel projects. The frontend's `packages/frontend/vercel.json` rewrites `/api/*` to the backend project, and `VITE_API_URL` is left empty, so the browser only ever talks to the site's own address and the login cookies are first-party. Calling the backend's own `*.vercel.app` address directly would make the cookies third-party (`vercel.app` is a public suffix), and private windows, Safari and phones block those.

### Sequence diagrams

```mermaid
sequenceDiagram
    title Sign-up (student example)
    actor U as User
    participant FE as Frontend (React/Vite)
    participant BE as Express API
    participant AUTH as Supabase Auth
    participant DB as Postgres
    U->>FE: Fill sign-up form (name, class code, username, password)
    FE->>FE: Validate fields
    FE->>BE: POST /api/auth/signup/student {username, password, displayName, classCode}
    BE->>BE: Check required fields, password ≥ 8
    alt missing/invalid fields
        BE-->>FE: 400 {error}
    end
    BE->>AUTH: admin.createUser(username@students.beatbound.app, password)
    AUTH->>AUTH: Hash password with bcrypt, store user
    AUTH-->>BE: user id
    BE->>DB: rpc create_student_profile(user id, username, name, class code)
    alt bad class code / username taken
        DB-->>BE: error
        BE->>AUTH: admin.deleteUser(user id) (undo)
        BE-->>FE: 400 invalid_class_code / 409 account_exists
        FE-->>U: Show error on the field
    else profile created
        DB-->>BE: ok (student, character, report, settings rows)
        BE->>AUTH: signInWithPassword
        AUTH-->>BE: JWT access token + refresh token
        BE-->>FE: 201 {user} + Set-Cookie bb_access, bb_refresh (httpOnly)
        FE-->>U: Go to /home
    end
```

```mermaid
sequenceDiagram
    title Sign-in
    actor U as User
    participant FE as Frontend (React/Vite)
    participant BE as Express API
    participant AUTH as Supabase Auth
    participant DB as Postgres
    U->>FE: Enter username/email + password
    FE->>BE: POST /api/auth/login {identifier, password}
    BE->>BE: Username → internal student email (if no "@")
    BE->>AUTH: signInWithPassword(email, password)
    AUTH->>AUTH: bcrypt compare with stored hash
    alt wrong credentials
        AUTH-->>BE: error
        BE-->>FE: 401 invalid_login
        FE-->>U: "Wrong username/email or password"
    else match
        AUTH-->>BE: JWT access token + refresh token
        BE->>AUTH: getUser(access token)
        BE->>DB: Read role + display name (users)
        BE-->>FE: 200 {user} + Set-Cookie bb_access, bb_refresh (httpOnly)
        FE-->>U: Go to /home
    end
```

```mermaid
sequenceDiagram
    title Protected request (teacher views a classroom)
    actor U as Teacher
    participant FE as Frontend (React/Vite)
    participant BE as Express API (requireAuth → requireRole → route)
    participant AUTH as Supabase Auth
    participant DB as Postgres (RLS)
    U->>FE: Open classroom
    FE->>BE: GET /api/classrooms/:id (browser sends bb_access cookie)
    alt no token
        BE-->>FE: 401
    end
    BE->>AUTH: getUser(token) – verify JWT
    alt invalid or expired
        AUTH-->>BE: error
        BE-->>FE: 401
        FE->>BE: POST /api/auth/refresh (bb_refresh cookie)
        alt refresh ok
            BE-->>FE: 200 + new cookies
            FE->>BE: Retry GET /api/classrooms/:id
        else refresh fails
            FE-->>U: Back to start / log in
        end
    end
    BE->>DB: Read user's role
    alt role is not TEACHER
        BE-->>FE: 403 forbidden
    end
    BE->>DB: SELECT classroom via user-scoped client
    DB->>DB: RLS: teacher_id = auth.uid()
    alt not this teacher's class
        DB-->>BE: no rows
        BE-->>FE: 404 classroom_not_found
    else owner
        DB-->>BE: classroom
        BE->>DB: Load roster (service layer)
        BE-->>FE: 200 {classroom, students}
        FE-->>U: Show roster
    end
```
