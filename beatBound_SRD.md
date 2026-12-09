# STUDENT PROJECT TEMPLATE (SRS)

_(INSTRUCTION FOR STUDENTS: THIS DOCUMENT SERVES AS THE FORMAL 'CONTRACT' FOR YOUR TEAM PROJECT. IT MUST BE MAINTAINED IN YOUR GITHUB REPOSITORY.)_

# beatBound

## SOFTWARE REQUIREMENTS SPECIFICATION

**INSTRUCTOR:** LARA NICHOLS-BROWN
**TERM:** FALL 2026
**SECTION:** 3

**THE ENGINEERING TEAM:**

1. STUDENT A: Amogh Arora — Lead Engineer
2. STUDENT B: Grigory Polunin — Scrum Master
3. STUDENT C: Edgar Olozagaste-Olea — Product Owner

**PROJECT ASSETS:**

- GITHUB: https://github.com/Grigory-CP/beatBound
- DEPLOYMENT: [LINK TO LIVE SITE]

**DOCUMENT HISTORY:**

| LAST DATE CHANGED | WHO                   | WHAT WAS CHANGED                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9/25/2026         | Amogh Arora           | Initial draft: product vision, Amogh's user stories, and related functional/non-functional requirements (TE2)                                                                                                                                                                                                                                                                                                                                                                                                           |
| 9/25/2026         | Edgar Olozagaste-Olea | Added 3 user stories along with corresponding functional requirements for TE2.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 9/25/2026         | Grigory Polunin       | Added 3 user stories along of functional requirements for TE2.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 10/1/2026         | Edgar Olozagaste-Olea | Added Section 5.3, Technology Stack: Music Functionality (Pitchy, Web Audio API, Tone.js, VexFlow).                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 10/1/2026         | Edgar Olozagaste-Olea | Aligned scope, user stories, functional requirements, and NFRs with the updated UML: removed assignments, teacher-created challenges, department head, songs, and note-reading; added student reports, friends, leaderboards, parent monitoring, and game settings. Described UML diagrams in 5.3.                                                                                                                                                                                                                      |
| 10/2/2026         | Amogh Arora           | TE3: Added consolidated class diagram (design/umls/beatBound_class_diagram.drawio.png) combining the 5 existing UMLs and revised to meet the TE3 rubric (solid directed associations with names and multiplicities, typed attributes on every class, non-persisted classes removed). Added use case diagram (design/umls/beatBound_use_case_diagram.png). Updated Section 5.3.                                                                                                                                          |
| 10/5/2026         | Edgar Olozagaste-Olea | Updated an image in the SRD.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 10/5/2026         | Edgar Olozagaste-Olea | Added audio-demo section to SRD.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 10/5/2026         | Amogh Arora           | Set up Supabase (PostgreSQL) database: schema migration from the TE3 class diagram (supabase/migrations/), seed data for challenges and enemies, backend Supabase client, and setup guide (docs/supabase-setup.md). Updated Section 5.2.                                                                                                                                                                                                                                                                                |
| 10/9/2026         | Amogh Arora           | TE3 resubmission: added operations to all classes in the class diagram; removed non-persisted annotation notes.                                                                                                                                                                                                                                                                                                                                                                                                         |
| 10/14/2026        | Amogh Arora           | TE4: Added architecture and high-level design diagrams (design/architecture/).                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 10/17/2026        | Amogh Arora           | Backend authentication: Express API with Supabase Auth (sign-up/login for students, teachers, parents; httpOnly cookie sessions; role middleware), sign-up DB functions migration, and teacher classroom creation. Updated Sections 4, 5.1, 5.2 and 9.                                                                                                                                                                                                                                                                  |
| 11/1/2026         | Amogh Arora           | Least-privilege Supabase access (user-scoped clients + RLS policies); classroom roster/management and levels/progress endpoints; updated API and database sections.                                                                                                                                                                                                                                                                                                                                                     |
| 11/6/2026         | Amogh Arora           | TE6 access control: frontend wired to the auth API (httpOnly cookie sessions, automatic refresh), protected home page, sign-up returns 201; added sequence diagram references and the frontend tech stack.                                                                                                                                                                                                                                                                                                              |
| 11/13/2026        | Amogh Arora           | S4 battle endpoints (US-02 / US-05): start a battle, submit turns, pause/resume/abandon, current battle and battle history; battles migration with student RLS read policies and atomic battle functions; roster now includes battles played. Updated Sections 5.1, 5.2 and 9.                                                                                                                                                                                                                                          |
| 11/13/2026        | Edgar Olozagaste-Olea | TE7 (#63–#65): Vitest/Supertest/React Testing Library setup and root `npm test`; pitch grading utilities built with TDD (`packages/frontend/src/audio/pitch.ts`); unit tests. Replaced the template traceability matrix (Section 8) with the real mapping.                                                                                                                                                                                                                                                              |
| 11/16/2026        | Edgar Olozagaste-Olea | Sign-up fix: server errors on the review step now return the user to the field's step; names capped at 30 characters (`invalid_display_name`). New student dashboard matching the Figma design (sample data until its APIs exist). Updated Sections 5.1 and 8.                                                                                                                                                                                                                                                          |
| 11/19/2026        | Amogh Arora           | TE7 automated testing: backend system tests (Supertest, Supabase mocked) and frontend UI tests (React Testing Library); TESTING.md documents tools, levels, mocks and limitations; README testing section. Updated Section 9.                                                                                                                                                                                                                                                                                           |
| 11/28/2026        | Amogh Arora           | Reports and leaderboards (US-06, US-07, US-11, US-12): student report, teacher student/classroom reports with struggling levels, classroom and global leaderboards with ranks computed on read; system tests for both. Updated Sections 5.1, 5.2 and 9.                                                                                                                                                                                                                                                                 |
| 11/28/2026        | Amogh Arora           | Parent accounts (US-09, US-13): link to a child with a parent link code (`link_parent_to_student` migration), list linked children, view a child's report, and read/update the child's game settings; system tests. Updated Sections 5.1, 5.2 and 9.                                                                                                                                                                                                                                                                    |
| 12/8/2026         | Edgar Olozagaste-Olea | Locked the six-world MVP game loop; added the quest map, microphone pitch and rhythm battle screen, pause/resume UI, six/ten-round battle rules, XP-only progression, and automated tests. Updated Sections 1, 5.1, 5.2, 5.4, 8 and 9.                                                                                                                                                                                                                                                                                  |
| 12/8/2026         | Edgar Olozagaste-Olea | Replaced role-dashboard mocks with authenticated student, teacher and parent portals; connected reports, rosters, classroom management, parent linking/settings and both leaderboards; enforced the parent daily time limit when starting battles. Updated Sections 5.1, 5.2, 8 and 9.                                                                                                                                                                                                                                  |
| 12/8/2026         | Edgar Olozagaste-Olea | Battle audio and listening: Pitchy pitch detection with a room-noise gate, a "Hear the note" reference tone, a 3-second countdown and 3-second listening window, any-octave grading, silence retried without using the round; rhythm rounds with a metronome count-in, a pattern preview and graded multi-tap patterns; paused/unfinished battles restored on load; parent sound toggle removed (game sound is always on); Rhythm Ruins pattern moved onto the 80 BPM grid. Updated Sections 3, 5.1, 5.2, 5.4, 8 and 9. |
| 12/8/2026         | Edgar Olozagaste-Olea | Quest variety (note pools, sung note sequences graded note by note, rotating rhythm tempos), a first-signup tutorial with a microphone check, and background music with crossfades, ducking and a mute button. Updated Sections 5.2, 5.4, 6, 8 and 9.                                                                                                                                                                                                                                                                   |
| 12/8/2026         | Edgar Olozagaste-Olea | Skeleton loading states and a shared page loader; student sign-up asks for the last-name initial (display name "Nova K."); battle "stay quiet" banner, scoring step and score reveal; music volume slider and three selectable songs per screen. Updated Sections 5.1, 5.4 and 9.                                                                                                                                                                                                                                       |

---

# beatBound

## SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

**COURSE:** CSC 3100-03
**DATE:** [SUBMISSION DATE]

---

## TABLE OF CONTENTS

1. INTRODUCTION ........................................ [PAGE #]
   - 1.1 PROJECT PURPOSE
   - 1.2 INTENDED AUDIENCE
   - 1.3 PROJECT SCOPE
2. USER STORIES ........................................ [PAGE #]
   - 2.1 USER FEATURES (THE "SHALL" STATEMENTS)
   - 2.2 ADMIN FEATURES
3. FUNCTIONAL REQUIREMENTS ........................................ [PAGE #]
4. NON-FUNCTIONAL REQUIREMENTS ........................................ [PAGE #]
   - 4.1 DATA INTEGRITY & SECURITY
   - 4.2 PERFORMANCE & USABILITY
5. SYSTEM ARCHITECTURE ........................................ [PAGE #]
   - 5.1 REST API ENDPOINTS
   - 5.2 DATABASE SCHEMA (MYSQL)
   - 5.3 UMLs
   - 5.4 TECHNOLOGY STACK: MUSIC FUNCTIONALITY
6. USER INTERFACE (UI) ........................................ [PAGE #]
   - 6.1 WIREFRAMES / MOCKUPS
7. DATA REQUIREMENTS ........................................ [PAGE #]
   - 7.1 LIST OF PERSISTENT DATA
8. TRACEABILITY MATRIX ........................................ [PAGE #]
9. APPENDICES ........................................ [PAGE #]

---

## 1. INTRODUCTION

- **PROBLEM STATEMENT:** Music practice built around repetitive drills (scales, pitch-matching, note-reading) is low-engagement for kids and young teens, and most practice apps aren't built for a teacher managing a whole class at once.
- **TARGET AUDIENCE:** Kids and young teens learning music, and the music teachers who instruct them.
- **SCOPE:** An MVP singing-and-rhythm RPG where students clear six sequential quest worlds through pitch-matching and rhythm battles, earn XP, and appear on classroom/global leaderboards. Teachers monitor classrooms and reports; linked parents view progress and set a daily time limit. Out of scope for MVP: friends, focus mode, assignments, cosmetics/collections, streaks, badges, random rewards, multiplayer battles, teacher-created challenges, monetization, and a full curriculum library.
- **PRODUCT VISION:** For kids and young teens who want music practice to feel like an adventure instead of a chore, beatBound is a singing-and-rhythm RPG that turns vocal pitch-matching and rhythm drills into monster-battling gameplay, with a teacher dashboard that lets instructors organize classes and track student progress. Unlike drill-based ear-training apps (e.g., Yousician, Simply Piano) or generic rhythm games (e.g., Beat Saber, Just Dance), beatBound combines RPG-style progression with classroom management tools built specifically for group music education.

| TEMPLATE ELEMENT                | CONTENT                                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Target customer                 | Kids and young teens, and the music teachers who instruct them                                                                          |
| Need / opportunity              | Music practice is repetitive and low-engagement as drills, and existing apps aren't built for classroom use                             |
| Product name                    | beatBound                                                                                                                               |
| Product category                | A singing-and-rhythm RPG with a teacher-managed classroom layer                                                                         |
| Key benefit                     | Turns individual practice into game progression, while giving teachers tools to organize and monitor a whole class                      |
| Primary competitive alternative | Drill-based ear-training/vocal apps (Yousician, Simply Piano) and generic rhythm games (Beat Saber, Just Dance)                         |
| Primary differentiation         | Combines RPG progression with built-in classroom management (rosters, class codes, progress dashboards) that neither alternative offers |

---

## 2. USER STORIES

USER STORIES FOLLOW THE FORMAT: "AS A [TYPE OF USER], I WANT TO [ACTION] SO THAT [VALUE/BENEFIT]."

- US-01: REAL-TIME PITCH FEEDBACK
- US-02: RHYTHM/PITCH BATTLES
- US-03: CHARACTER PROGRESSION

| ID    | Requirement                                                                                                                                                                     | Priority | Author                |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------- |
| US-01 | As a student, I want to sing into my microphone and get real-time feedback on my pitch accuracy so that I know whether I'm hitting the right notes during a battle.             | 1        | Amogh Arora           |
| US-02 | As a student, I want to battle monsters by completing rhythm and pitch-matching challenges so that practicing music feels like playing a game instead of a chore.               | 1        | Amogh Arora           |
| US-03 | As a student, I want my character to level up and unlock new challenges as I improve so that I stay motivated to keep practicing.                                               | 2        | Amogh Arora           |
| US-04 | As a teacher, I want to be able to provide my students with unique class codes to join my classroom so that I may be able to monitor their progress.                            | 1        | Edgar Olozagaste-Olea |
| US-05 | As a student, I want to be able to pause and resume my challenges so that I do not lose progress if I am interrupted.                                                           | 2        | Edgar Olozagaste-Olea |
| US-06 | As a teacher, I want to see which challenges my students struggle with the most so that I can focus my support where it is needed.                                              | 3        | Edgar Olozagaste-Olea |
| US-07 | As a teacher, I want to view progress reports for my classroom and for each student so that I can monitor engagement and discuss progress with parents.                         | 1        | Grigory Polunin       |
| US-08 | As a teacher, I want an engaging, but distraction free platform from my students to learn, where other app usage can be restricted to maintain student focus.                   | 2        | Grigory Polunin       |
| US-09 | As a parent, I want my child to learn music through interactive approaches, while being able to reduce or disable and control game options, and gambling-like in game features. | 3        | Grigory Polunin       |
| US-10 | As a student, I want to send and accept friend requests from other students so that I can connect with friends and stay motivated.                                              | 3        | Edgar Olozagaste-Olea |
| US-11 | As a student, I want to see how I rank among my classmates on a classroom leaderboard so that I feel motivated to improve.                                                      | 3        | Edgar Olozagaste-Olea |
| US-12 | As a student, I want my classroom to appear on a global leaderboard so that my class can compete with other classrooms.                                                         | 3        | Edgar Olozagaste-Olea |
| US-13 | As a parent, I want to view my child's progress report so that I can follow their practice.                                                                                     | 2        | Edgar Olozagaste-Olea |

---

## 3. FUNCTIONAL REQUIREMENTS

THE SYSTEM SHALL...

| ID    | REQUIREMENT                                                                                                                                                                                                                   | PRIORITY |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-01 | Analyze microphone audio input and provide real-time pitch-accuracy feedback during gameplay.                                                                                                                                 | 1        |
| FR-02 | Present rhythm and pitch-matching challenges as "battles" against in-game enemies.                                                                                                                                            | 1        |
| FR-03 | Track player level/progression and unlock new challenges based on performance.                                                                                                                                                | 2        |
| FR-04 | Teacher and student specific sign-up roles.                                                                                                                                                                                   | 1        |
| FR-05 | A classroom providing teachers with oversight of their students.                                                                                                                                                              | 1        |
| FR-06 | Pause and resume functionality inside each match.                                                                                                                                                                             | 2        |
| FR-07 | Stored progress for each specific level.                                                                                                                                                                                      | 2        |
| FR-08 | A classroom report showing teachers each student's progress and the challenges the class struggles with most.                                                                                                                 | 3        |
| FR-09 | A student-only friends system where students can send, accept, decline, and remove friend requests.                                                                                                                           | 3        |
| FR-10 | A student report for each student that tracks score, battles won, accuracy, and progress on every level, updated only by that student's own gameplay.                                                                         | 2        |
| FR-11 | A classroom leaderboard ranking the students in a classroom using their student reports.                                                                                                                                      | 3        |
| FR-12 | A global leaderboard ranking classrooms against each other.                                                                                                                                                                   | 3        |
| FR-13 | Parent accounts that can be linked to a student and can view that student's report.                                                                                                                                           | 2        |
| FR-14 | Per-student game settings that a parent can use to limit daily play time. (Random-reward controls are deferred with random rewards. Game sound is always on, because reference notes and the metronome are part of gameplay.) | 3        |

_(Functional requirement for US-08 is pending a team decision on teacher focus mode.)_

---

## 4. NON-FUNCTIONAL REQUIREMENTS

- **INTEGRITY:** All audio and gameplay data submissions must be validated to handle malformed or unexpected input without crashing gameplay.
- **SECURITY:** IMPLEMENT BCRYPT FOR PASSWORD HASHING AND ENVIRONMENT VARIABLES FOR DB CREDENTIALS. Because primary users are minors, the system should collect minimal personal data. Student accounts require only a username, password, display name and teacher-issued class code; students never provide an email (teachers and parents sign in with email). Friends lists and leaderboards display only display names.
- **SECURITY:** Least privilege: user requests run with a user-scoped database client so RLS is enforced; admin access is restricted to backend service modules.
- **USABILITY:** Pitch-detection feedback should feel real-time (well under 200ms latency). The student-facing UI must be usable by the target age group, with minimal text, clear icons, and simple navigation; the teacher dashboard should let a teacher check student progress in a few clicks.

---

## 5. SYSTEM ARCHITECTURE

**Application stack:** the frontend is React + Vite (TypeScript, React Router) in `packages/frontend`; the backend is an Express API in `packages/backend`; the database and authentication are Supabase (PostgreSQL + Supabase Auth). In local development the Vite dev server runs on port 3000 and proxies `/api` requests to the Express backend on port 4000, so the browser only talks to one origin.

### 5.1 REST ENDPOINTS

Base URL (local): `http://localhost:4000` (reached from the frontend through the Vite `/api` proxy on port 3000). All requests and responses are JSON. After sign-up or login the session is kept in httpOnly cookies, so the frontend must call `fetch` with `credentials: "include"`. Errors return `{ "error": "<code>", "message": "<text>" }`. Common status codes: 200 for success, 201 for a successful sign-up, 400 for invalid input (including `invalid_class_code`, `invalid_username` and `invalid_display_name`), 401 when not signed in or for `invalid_login`, 403 for the wrong role or a locked level, 404 when a resource is not found or is not yours, and 409 for `account_exists`.

**Implemented**

| METHOD | URL                                       | ACCESS           | DESCRIPTION                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------ | ----------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | /api/health                               | Public           | Health check.                                                                                                                                                                                                                                                                                                                                                                                                              |
| POST   | /api/auth/signup/student                  | Public           | Create a student account. Body: `username`, `password`, `displayName`, `classCode`. The sign-up form builds `displayName` from the first name and last-name initial ("Nova K."), so classmates with the same first name are told apart on leaderboards. Joins that classroom and creates the student's report, character and game settings. Returns 201 with `{ user }` and sets the session cookies.                      |
| POST   | /api/auth/signup/teacher                  | Public           | Create a teacher account. Body: `email`, `password`, `displayName`, optional `schoolName`. Returns 201 with `{ user }` and sets the session cookies.                                                                                                                                                                                                                                                                       |
| POST   | /api/auth/signup/parent                   | Public           | Create a parent account. Body: `email`, `password`, `displayName`. Returns 201 with `{ user }` and sets the session cookies.                                                                                                                                                                                                                                                                                               |
| POST   | /api/auth/login                           | Public           | Log in. Body: `identifier` (student username or teacher/parent email), `password`. Returns 200 with `{ user }` and sets the session cookies; wrong credentials return 401 `invalid_login`.                                                                                                                                                                                                                                 |
| POST   | /api/auth/refresh                         | Session          | Uses the `bb_refresh` cookie to get a new session and resets both cookies; returns `{ ok: true }`, or 401 if the refresh cookie is missing or invalid.                                                                                                                                                                                                                                                                     |
| POST   | /api/auth/logout                          | Session          | Revokes the current Supabase session (other devices stay signed in) and clears both session cookies (`bb_access`, `bb_refresh`), even if Supabase is unavailable; returns `{ ok: true }`.                                                                                                                                                                                                                                  |
| GET    | /api/auth/me                              | Logged in        | Returns `{ user: { id, role, displayName } }` for the signed-in user.                                                                                                                                                                                                                                                                                                                                                      |
| POST   | /api/classrooms                           | Teacher          | Create a classroom with a generated 6-character class code. Body: `name`.                                                                                                                                                                                                                                                                                                                                                  |
| GET    | /api/classrooms                           | Teacher          | List the teacher's own classrooms.                                                                                                                                                                                                                                                                                                                                                                                         |
| GET    | /api/classrooms/:id                       | Teacher          | Classroom details and student roster (username, display name, level, XP, total score, battles played/won, and accuracy). Another teacher's classroom returns 404.                                                                                                                                                                                                                                                          |
| PATCH  | /api/classrooms/:id                       | Teacher          | Rename or archive (`is_active`) a classroom they own.                                                                                                                                                                                                                                                                                                                                                                      |
| GET    | /api/classrooms/mine                      | Student          | The student's classroom, teacher name, and 8-character parent link code.                                                                                                                                                                                                                                                                                                                                                   |
| GET    | /api/levels                               | Logged in        | Quest list, including description, round count, boss flag and XP reward; for students, also includes unlocked/completed state, best score/accuracy, attempts, and character level/XP.                                                                                                                                                                                                                                      |
| GET    | /api/levels/:levelNumber                  | Logged in        | One quest's metadata and pitch or rhythm config; locked quests return 403 for students.                                                                                                                                                                                                                                                                                                                                    |
| POST   | /api/levels/:levelNumber/attempts         | Student          | Record `{ score, accuracy }`; pass requires accuracy ≥ 70. The first clear awards the level's XP, recalculates character level (`1 + floor(XP/100)`), and unlocks newly available levels.                                                                                                                                                                                                                                  |
| POST   | /api/battles                              | Student          | Start a battle. Body: `{ levelNumber }`. Returns 201 with `{ battle }`. Any other ACTIVE or PAUSED battle of this student is abandoned. Returns 403 `time_limit_reached` when the linked parent's daily limit has been used; also 403 `level_locked`, 404 `level_not_found`, or 400 `invalid_level`.                                                                                                                       |
| GET    | /api/battles                              | Student          | The student's 20 most recent battles, newest first, each with its enemy. Returns `{ battles }`.                                                                                                                                                                                                                                                                                                                            |
| GET    | /api/battles/current                      | Student          | The student's ACTIVE or PAUSED battle, or `{ battle: null }`.                                                                                                                                                                                                                                                                                                                                                              |
| GET    | /api/battles/:id                          | Student          | One of the student's own battles; anyone else's returns 404 `battle_not_found`. 400 `invalid_id`.                                                                                                                                                                                                                                                                                                                          |
| POST   | /api/battles/:id/turns                    | Student          | Submit one turn. Body: `{ score, accuracy }` (integer ≥ 0, number 0–100, else 400 `invalid_turn`). Returns `{ battle, turn: { player_damage, enemy_damage }, outcome: ONGOING / WON / LOST, level_result }`. 409 `battle_not_active` if the battle isn't ACTIVE.                                                                                                                                                           |
| POST   | /api/battles/:id/pause, /resume, /abandon | Student          | Pause (ACTIVE → PAUSED), resume (PAUSED → ACTIVE), or abandon (ACTIVE/PAUSED → ABANDONED). Returns `{ battle }`; 409 `battle_not_active` for the wrong current status.                                                                                                                                                                                                                                                     |
| GET    | /api/reports/me                           | Student          | The student's own report: `{ report: { total_score, battles_played, battles_won, average_accuracy }, levels, struggling }`. `levels` are the student's level progress (`level_number`, `title`, `type`, `best_score`, `best_accuracy`, `attempts`, `completed`, `last_played_at`) sorted by level number; `struggling` lists levels not completed after 3 or more attempts. 404 `student_not_found` if there is no report. |
| GET    | /api/reports/students/:id                 | Teacher          | The same report plus `student: { user_id, display_name, level, xp }` for a student (`:id` is the student's user UUID, else 400 `invalid_id`) in one of the teacher's classrooms. Any other student returns 404 `student_not_found`, the same as an unknown id.                                                                                                                                                             |
| GET    | /api/reports/classrooms/:id               | Teacher          | `{ classroom: { class_id, name }, report, student_count, students }` for a classroom the teacher owns: the classroom report (average score/accuracy, total battles won; zeros if none yet) and the roster. 404 `classroom_not_found` otherwise; 400 `invalid_id`.                                                                                                                                                          |
| GET    | /api/reports/classrooms/:id/challenges    | Teacher          | Aggregates attempts, students attempted, pass rate, and average best accuracy for attempted challenges in a classroom the teacher owns, ordered from lowest pass rate to highest. Another teacher's classroom returns 404.                                                                                                                                                                                                 |
| GET    | /api/leaderboards/classroom/:id           | Teacher, Student | `{ leaderboard: [{ rank, user_id, display_name, level, total_score, average_accuracy, is_me }] }` for the teacher's own classroom or the student's own classroom, sorted by total score, then accuracy, then name. Ties share a rank (1, 2, 2, 4). 404 `classroom_not_found` otherwise; 400 `invalid_id`.                                                                                                                  |
| GET    | /api/leaderboards/global                  | Logged in        | Top 20 active classrooms by average score, then total battles won, with the same tie ranking: `{ leaderboard: [{ rank, class_id, name, average_score, average_accuracy, total_battles_won }] }`. No student names.                                                                                                                                                                                                         |
| POST   | /api/parents/link                         | Parent           | Link to a child. Body: `{ code }` (the student's 8-character parent link code; trimmed and uppercased, else 400 `invalid_code`). An unknown code returns 404 `invalid_code` with the same message. Linking the same child again is allowed. Returns `{ child: { user_id, display_name } }`.                                                                                                                                |
| GET    | /api/parents/children                     | Parent           | The parent's linked children: `{ children: [{ user_id, display_name, level, xp }] }`, sorted by name.                                                                                                                                                                                                                                                                                                                      |
| GET    | /api/parents/children/:id/report          | Parent           | A linked child's report, same shape as `/api/reports/students/:id`. `:id` is the child's user UUID (else 400 `invalid_id`); a child the parent isn't linked to returns 404 `student_not_found`.                                                                                                                                                                                                                            |
| GET    | /api/parents/children/:id/settings        | Parent           | A linked child's game settings: `{ settings: { student_id, random_rewards_enabled, daily_time_limit_min, updated_at } }`. 404 `student_not_found` if not linked.                                                                                                                                                                                                                                                           |
| PATCH  | /api/parents/settings                     | Parent           | Update a linked child's game settings. Body: `{ student_id, random_rewards_enabled?, daily_time_limit_min? }` (a boolean; an integer 1–1440 or `null` for no limit). Unknown fields, including the removed `sound_enabled`, are ignored; no valid field or a wrong type returns 400 `invalid_fields`. Returns `{ settings }`; 404 `student_not_found` if not linked.                                                       |

**Planned** (see TE4 high-level design)

| METHOD                | URL          | ACCESS  | DESCRIPTION                                      |
| --------------------- | ------------ | ------- | ------------------------------------------------ |
| POST / PATCH / DELETE | /api/friends | Student | Send, accept/decline and remove friend requests. |

### 5.2 DATABASE SCHEMA (POSTGRESQL / SUPABASE)

The database is hosted on Supabase (PostgreSQL). The full schema is version-controlled as migrations: `supabase/migrations/20261003000000_initial_schema.sql` (18 tables, translated directly from the TE3 class diagram) and `supabase/migrations/20261017000000_auth_signup_functions.sql` (sign-up and classroom functions). Setup instructions: `docs/supabase-setup.md`.

- Accounts are managed by Supabase Auth, which hashes passwords with bcrypt.
- `users` plus one of `students` / `teachers` / `parents` implements the User inheritance.
- Many-to-many associations use join tables: `parent_students`, `character_unlocks`.
- Least privilege: the backend uses a per-request user-scoped Supabase client (publishable key plus the user's access token), so Row Level Security applies to normal reads and updates. The secret-key admin client can only be imported from `src/services/`; service functions use it for sign-up and profile work, classroom and roster lookups, progress reads, and the attempt function.
- Classroom RLS policies let teachers read and update only their own classrooms (`teacher_id = auth.uid()`).
- Level attempts run in one database function, `record_level_attempt`, so progress, XP, level-ups, unlocks, and report totals update together or not at all. Only the backend's `service_role` can execute it.
- Scores come from in-browser pitch grading; the server validates ranges only. Anti-cheat is out of scope.
- Battles: three database functions (`start_battle`, `submit_battle_turn`, `set_battle_status`) do all battle writes, each in one transaction; only `service_role` can execute them. All three return the same Battle JSON (`battle_id`, `status`, `outcome`, `level_number`, `challenge_type`, `round_limit`, `enemy`, player/enemy health, `score`, `accuracy`, `turns`, `started_at`, `ended_at`), built by one private helper (`battle_json`).
  - Start: the level must exist and be unlocked (`unlock_level` ≤ character level). Enemies are ordered by max health, then id, and the enemy at position `least(difficulty, number of enemies)` is used. Any ACTIVE or PAUSED battle of the character is marked ABANDONED. The new battle starts ACTIVE with the character's max health and the enemy's max health.
  - Turn: only the owner's ACTIVE battle accepts turns (another student's battle returns `battle_not_found`). Scores add up and accuracy is the running average (2 decimals). Regular quests resolve after 6 rounds and boss quests after 10; average accuracy of at least 70 wins. Health changes visualize round performance but cannot end the battle before its configured final round.
  - Win (enemy at 0 HP): the battle is COMPLETED; the student's `battles_played` and `battles_won` and the classroom's `total_battles_won` go up by 1; the battle's total score and average accuracy are recorded as a level attempt through `record_level_attempt`, which returns `level_result`.
  - Loss (player at 0 HP): the battle is COMPLETED, `battles_played` goes up by 1, and the failed level attempt is recorded so struggling-level reports include losses.
  - Pause/resume/abandon change the status as listed in 5.1; abandoned battles don't count as played.
  - RLS: students can read their own character and their own battles; the GET battle routes use the user-scoped client.
- Reports and leaderboards read existing tables (`student_reports`, `level_progress`, `classroom_reports`) through the admin client in `reports.service.js` and `leaderboards.service.js`, which check ownership explicitly (teacher owns the classroom, or the student belongs to it); no migration was needed. Ranks are computed on every read with competition ranking (ties share a rank, the next rank skips), so they are never stale; the `student_reports.class_rank` and `classroom_reports.global_rank` columns stay unused.
- New migrations: `20261101000000_classrooms_rls.sql`, `20261102000000_classroom_policies.sql`, `20261102000100_level_attempts.sql`, `20261113000000_battles.sql`, `20261128000000_parent_links.sql`, `20261208000000_mvp_gameplay.sql`, `20261209000000_rhythm_ruins_pattern.sql` (moves the level 4 pattern onto the 80 BPM grid), and `20261209000100_quest_variety.sql` (adds `pitch_challenges.sequence_length` and `rhythm_challenges.tempo_options` and updates the quest content).
- MVP quest content: six sequential challenges are seeded by the gameplay migration. First clears award 100 XP, every 100 XP raises the character level, and unlock levels 1–6 enforce the quest order. `challenges.round_count` and `challenges.is_boss` are the shared database source of truth for the API and battle engine.
- Quest variety: `target_notes` is a note pool and `sequence_length` says how many notes a round asks for; `tempo_options` lists the tempos a rhythm quest rotates through (`beat_pattern` is stored at `tempo_bpm` and scaled). The browser picks each round's notes or tempo with a generator seeded by the battle id and round number, so a round stays the same after a refresh and nothing extra is stored. `GET /api/levels/:levelNumber` returns these columns in `config` (the route selects `*`).
- Game sound: `game_settings.sound_enabled` is no longer read or written by the API. Reference notes and the metronome are part of gameplay, so sound is always on; the column stays because pushed migrations are not edited.
- Daily time limit: before starting a battle, `battles.service.js` compares `students.minutes_played_today` with `game_settings.daily_time_limit_min`. Completed battles add their elapsed time, rounded up to a minute and capped at 60 minutes; a new UTC day starts from zero. Once the limit is reached the next battle returns `time_limit_reached`.
- Parent links: `link_parent_to_student(p_parent_id, p_code)` (security definer, `search_path = ''`, executable only by `service_role`) finds the student by `students.parent_link_code` (uppercased and trimmed), inserts the `parent_students` row (repeat links are a no-op), makes sure the student has a `game_settings` row, and returns the student's id, all in one transaction; an unknown code raises `invalid_code`. The migration also backfills a `game_settings` row for every existing student. `parents.service.js` checks the `parent_students` link before every child report, settings read and settings upsert.
- Sign-up is atomic: the backend creates the Supabase Auth account, then one database function (`create_student_profile`, `create_teacher_profile`, `create_parent_profile`) creates all profile rows in a single transaction; if it fails, the account is deleted.
- Students sign in with a username (stored in `students.username`); their auth account uses a hidden internal email, so no student email is collected.
- Class codes (6 characters) and parent link codes (8 characters) are generated in the database and avoid look-alike characters (0/O, 1/I).
- Public sign-up through Supabase is disabled; accounts can only be created through the backend.

#### Access control flow

- Passwords are hashed with bcrypt by Supabase Auth; they are never stored in our tables, logged, or sent in URLs.
- Sign-in returns a signed JWT access token (`bb_access`) and a refresh token (`bb_refresh`) as httpOnly, `SameSite=Lax` cookies (`Secure` in production); the frontend never reads or stores tokens (no localStorage). An `Authorization: Bearer` header is also accepted.
- The frontend sends cookies with `credentials: "include"`; on a 401 it calls `/api/auth/refresh` once and retries the request, otherwise it returns to the start page.
- Backend checks: `requireAuth` (401) → `requireRole` (403) → Row Level Security in Postgres via a user-scoped client (another user's data → 404/empty).
- The protected `/home` route loads the user via `/api/auth/me` and renders the authenticated role portal. Students see persisted XP, quests, reports, classroom details and leaderboards; teachers manage classrooms and view rosters/reports/leaderboards; parents link children, view progress and set sound and daily-time controls. The old public mock routes redirect to `/home`.
- Sequence diagrams for sign-up, sign-in, and a protected request are in README.md (Access control section).

### 5.3 UMLs

#### Class Diagram

![Class Diagram](<design/umls/beatBound_class_diagram(TE3).png>)

Consolidated persisted data model. Edit the file in draw.io (or the VS Code Draw.io Integration extension); the image updates when saved.

#### Use Case Diagram

![Use Case Diagram](design/umls/beatBound_use_case_diagram_v2.png)

Students are the only role that plays the game. Teachers and parents act as monitors.

1. **Users and classrooms:** `User` is an abstract class extended by `Student`, `Teacher`, and `Parent`. A teacher manages classrooms, a classroom enrolls students, a parent is a guardian of students, and each student has `GameSettings`.
2. **Reports and leaderboards:** Each student owns one `StudentReport`. Each classroom has one `ClassroomReport` that ranks its students' reports. The `GlobalLeaderboard` ranks classrooms. Teachers and parents view reports.
3. **Friends system:** A `Friendship` links two student accounts as requester and addressee, with a status of pending, accepted, or declined.
4. **Progression and levels:** Each `StudentReport` contains one `LevelProgress` per fixed `Challenge`. `Challenge` is abstract and is extended by `PitchChallenge` and `RhythmChallenge`. A student's `Character` has health and experience and unlocks challenges.
5. **Battle:** A student plays `Battle`s. Each battle runs one challenge, pits the student's character against an enemy, uses the `PitchAnalyzer`, tracks a `BattleStatus`, and updates the student's report.

### 5.4 TECHNOLOGY STACK: MUSIC FUNCTIONALITY

#### Pitchy

Pitchy is a lightweight JavaScript library that detects the pitch of a sound in real time, using the McLeod Pitch Method. Given a short chunk of audio samples, it returns the detected frequency in Hz along with a "clarity" value from 0 to 1 that indicates how reliable the reading is. beatBound uses Pitchy (`packages/frontend/src/audio/microphone.ts`) to determine which note a student is singing, then compares it against the target note to give real-time accuracy feedback during battles (FR-01). Readings with a clarity below 0.9 are ignored, which filters out background noise, breath and silence.

#### Web Audio API

The Web Audio API is a browser-native JavaScript API that requires no installation. It has two main roles in beatBound:

- **Input:** It captures the student's microphone audio and passes it to Pitchy for analysis. All audio is processed locally in the browser, and only scores and progress are sent to the server, which supports our requirement to collect minimal data on minors.
- **Output:** It plays audio to the student's browser, including reference tones for pitch challenges, metronome clicks for rhythm challenges, and sound effects for battles.

It also provides the audio clock used to time rhythm challenges, and it supports pausing and resuming audio for the pause feature (FR-06).

The Web Audio API and Pitchy are all that is needed for a working MVP. The following optional libraries could improve both the developer and user experience if time allows.

#### Audio Demo / Proof of Concept

A standalone `audio-demo/` has been implemented as a proof of concept for beatBound's core music functionality. The demo provides a minimal implementation of the Web Audio API and Pitchy without integrating the functionality into the full game interface.

The demo:

- Requests access to the user's microphone through the Web Audio API.
- Captures microphone audio in real time and provides audio samples to Pitchy for analysis.
- Uses Pitchy to detect the fundamental frequency of the incoming audio.
- Converts the detected frequency into musical pitch information that can be displayed to the user.
- Provides simple controls for starting and stopping microphone analysis.
- Uses a minimal interface so the underlying audio-processing functionality can be tested and demonstrated independently of the final game UI.

The purpose of the demo is to validate the technical approach described for FR-01 before integrating pitch detection into the battle system. It demonstrates that browser microphone input can be analyzed in real time using the same technologies planned for the production application.

The `audio-demo/` is currently a standalone proof of concept and should not be considered the final architecture or user interface for beatBound. Its functionality will later be incorporated into pitch-based challenges and the `PitchAnalyzer` component of the main application.

The production battle screen (`packages/frontend/src/pages/BattleArena.tsx`) now uses this approach:

- **Pitch rounds:** "Hear the note" plays the target note as a reference tone (`audio/tones.ts`). "Check my note" starts a 3-second countdown, during which the room's noise level is measured. The microphone then listens for 3 seconds with a live level meter and the detected note. Only clear readings (Pitchy clarity ≥ 0.9) that are louder than the room's noise gate count. The note must be held for the quest's `hold_time_ms`; the attack is skipped and the median of the steady part is graded (`audio/microphone.ts`). Any octave of the target note counts, because children, teens and adults sing in different octaves. If no clear note is heard, or the note is too short, the student is asked to try again and the round is not used.
- **Rhythm rounds:** "Hear the rhythm" plays a four-click count-in, then the quest's beat pattern over the metronome. "Start round" plays the count-in and metronome; the student taps the pattern with the button or the space bar. Clicks are scheduled on the Web Audio clock, and each tap is matched to the nearest pattern beat (`game/rhythm.ts`). Taps during the count-in are ignored, missed beats score 0, and extra taps cost points.
- **Variety:** pitch rounds draw from the quest's note pool (never the same single note twice in a row); boss quests ask for stepwise runs of 2 or 3 notes, sung one note per click and graded note by note. Rhythm quests rotate through three tempos in a shuffled order (`game/rounds.ts`).
- **Background music** (`audio/music.ts`, `docs/music.md`): one looping MP3 per kind of screen (lobby, student, battle, calm for teachers and parents) in `packages/frontend/public/music/`, routed through the Web Audio API so it can crossfade and duck. It is lowered under reference notes and fades out while the microphone listens and during rhythm rounds. A music button on every screen opens mute, a volume slider and a choice of three songs for the current screen; all are remembered on the device.
- Only the resulting score and accuracy are sent to the backend; audio is never uploaded.

#### Tone.js (optional)

Tone.js is a library built on top of the Web Audio API that simplifies working with music. It would provide:

- Better-sounding synthesized notes for reference tones.
- Tempo-based scheduling, so rhythm challenges can be defined in BPM and note lengths rather than raw timestamps.
- Easy conversion between note names, MIDI numbers, and frequencies.

It would reduce the amount of custom timing code we have to write, at the cost of a larger bundle size.

#### VexFlow (optional, future)

VexFlow is a library that renders standard music notation (staves, clefs, and notes) in the browser as SVG. It is not needed for the MVP, since note-reading challenges are out of scope. It would become useful if note-reading challenges are added later, to show real sheet music at a higher level of quality than hand-drawn graphics. It only draws the notation. Scoring and answer checking would remain our own game logic.

---

## 6. USER INTERFACE (UI)

### 6.1 WIREFRAMES / MOCKUPS

**First-signup tutorial** (`packages/frontend/src/pages/Tutorial.tsx`): after a student signs up they see three short, skippable steps before the dashboard (later logins go straight to `/home`): (1) what beatBound is, (2) a sound check with a test note and a microphone permission check with a live level meter, so the browser asks for the microphone here instead of in the middle of a battle, and (3) how pitch and rhythm rounds work, ending with "Jump into battle" (World 1) or "Go to my dashboard".

---

## 7. DATA REQUIREMENTS

---

## 8. TRACEABILITY MATRIX

Each user story's functional requirements, where they are implemented, and the automated tests that cover them. Paths are relative to the repo root. Status as of 12/8/2026.

| User story                              | FR           | Implemented in                                                                                                                                                               | Automated tests                                                                          | Status                                                                                                       |
| --------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| US-01 Real-time pitch feedback          | FR-01        | `packages/frontend/src/audio/microphone.ts` (Pitchy), `audio/pitch.ts`, `audio/tones.ts`, `pages/BattleArena.tsx`                                                            | `audio/microphone.test.ts`, `audio/pitch.test.ts`, `pages/BattleArena.test.tsx`          | Implemented: reference note, countdown, 3-second listening, noise gate; needs live-device acceptance testing |
| US-02 Rhythm/pitch battles              | FR-02        | Battle routes/service, `20261113000000_battles.sql`, `20261208000000_mvp_gameplay.sql`, `20261209000000_rhythm_ruins_pattern.sql`, `pages/BattleArena.tsx`, `game/rhythm.ts` | Backend `battles.system.test.js`; frontend `game/rhythm.test.ts`, `BattleArena.test.tsx` | Six/ten-round pitch and rhythm battles with a metronome and graded tap patterns                              |
| US-03 Character progression             | FR-03, FR-07 | Levels routes/service, `20261102000100_level_attempts.sql`, `20261208000000_mvp_gameplay.sql`, `pages/QuestMap.tsx`                                                          | `pages/QuestMap.test.tsx`, `StudentHome.test.tsx`                                        | Six-world XP quest map implemented                                                                           |
| US-04 Class codes                       | FR-04, FR-05 | Auth/classroom routes and services, signup migration, `Signup.tsx`, `TeacherPortal.tsx`                                                                                      | Auth/classroom backend tests; frontend signup and login UI tests                         | Implemented: create, list, roster, copy code and archive                                                     |
| US-05 Pause and resume                  | FR-06        | Battle pause/resume routes; `pages/BattleArena.tsx` reloads the unfinished battle from `/api/battles/current`                                                                | `battles.system.test.js`, `BattleArena.test.tsx`                                         | Implemented: a paused or interrupted battle comes back with the same round and health                        |
| US-06 Challenges students struggle with | FR-08        | Reports service/routes, failed-attempt recording, `ParentPortal.tsx`, `TeacherPortal.tsx`                                                                                    | `reports.system.test.js`, `challengeStats.test.js`, portal UI tests                      | Implemented                                                                                                  |
| US-07 Progress reports                  | FR-08, FR-10 | Report routes/services and student/classroom report tables; teacher/parent/student portals                                                                                   | `reports.system.test.js`, portal and login UI tests                                      | Implemented                                                                                                  |
| US-08 Distraction-free platform         | Pending      | —                                                                                                                                                                            | —                                                                                        | Deferred from MVP                                                                                            |
| US-09 Parent game controls              | FR-14        | Parent settings routes/service, `game_settings`, `ParentPortal.tsx`, battle time-limit enforcement                                                                           | `parents.system.test.js`, `battleTime.test.js`, `ParentPortal.test.tsx`                  | Daily time limit implemented; sound is always on; random rewards deferred                                    |
| US-10 Friends                           | FR-09        | —                                                                                                                                                                            | —                                                                                        | Deferred from MVP                                                                                            |
| US-11 Classroom leaderboard             | FR-11        | Leaderboard routes/service, `StudentLeaderboards.tsx`, `TeacherPortal.tsx`                                                                                                   | `leaderboards.system.test.js`, `StudentLeaderboards.test.tsx`                            | Implemented                                                                                                  |
| US-12 Global leaderboard                | FR-12        | Leaderboard routes/service, `StudentLeaderboards.tsx`, `TeacherPortal.tsx`                                                                                                   | `leaderboards.system.test.js`, `StudentLeaderboards.test.tsx`                            | Implemented                                                                                                  |
| US-13 Parent progress view              | FR-13        | Parent link/report routes and services, parent link migration, `ParentPortal.tsx`                                                                                            | `parents.system.test.js`, `ParentPortal.test.tsx`                                        | Implemented                                                                                                  |

---

## 9. AI USAGE & DISCLOSURE (MANDATORY)

- **MODEL(S) USED:** [E.G., CLAUDE 3.5, GPT-4O] Claude
- **PROMPTS USED DURING CODING:**
  Help with generating the actual diagram after feeding it all the details
- **Backend authentication (10/17/2026):** Claude (Anthropic) generated the sign-up/classroom database migration and the Express authentication code (routes, middleware, services) from our TE3 schema and TE4 design. Tested by Amogh Arora against our Supabase project: teacher sign-up, login, classroom creation, student sign-up with class code, `/api/auth/me`, and role checks (403 for students on teacher routes) all passed.
- **Least-privilege access and classroom/levels endpoints (11/1/2026):** AI assistants (Claude and GitHub Copilot) were used to plan the least-privilege refactor and the classroom/levels endpoints, generate the code and migrations, and write/run temporary API tests. All changes were reviewed and tested by Amogh Arora.
- **TE6 access control (11/6/2026):** AI assistants (Claude and GitHub Copilot) were used to plan and implement the TE6 frontend auth wiring and protected home page, write the sequence diagrams, and run temporary end-to-end tests (14 checks). All changes were reviewed and tested by Amogh Arora.
- **Battle endpoints (11/13/2026):** Claude (Anthropic) generated the battles migration (RLS read policies and the start/turn/status database functions), the battle service and routes, and a temporary API test script (48 checks: damage and HP math, win/loss bookkeeping, level XP on a win, pause/resume/abandon, locked levels, other students' battles, role checks, and input validation), all from rules written by Amogh Arora. All changes were reviewed and tested by Amogh Arora.
- **TE7 test setup, TDD and unit tests (11/13/2026):** Claude (Anthropic) set up Vitest, Supertest and React Testing Library, split the backend into `app.js`/`server.js`, wrote `pitch.ts` test-first (red, green and refactor as separate commits), wrote the backend and frontend unit tests and the TDD write-up in TESTING.md, and drafted the Section 8 traceability matrix from the code. Each step was shown to Edgar Olozagaste-Olea before it was committed, and he ran the tests locally.
- **Sign-up fix and student home page (11/16/2026):** Claude (Anthropic) found why sign-up errors were invisible on the review step and fixed it, added the 30-character name check, built the student dashboard from our Figma design, and wrote the tests. Each change was shown to Edgar Olozagaste-Olea before it was committed.
- **TE7 system tests, UI tests and testing docs (11/19/2026):** Claude (Anthropic) wrote the backend system tests (`classrooms.system.test.js`, `battles.system.test.js`, and the shared Supabase test double), the frontend UI tests (`Login.ui.test.tsx`, `Home.ui.test.tsx`, and the fetch stub), and the TESTING.md and README testing sections, from test cases specified by Amogh Arora. All changes were reviewed by Amogh Arora; `npm test` passes (100 tests).
- **Reports and leaderboards (11/28/2026):** Claude (Anthropic) generated the reports and leaderboards services and routes and their system tests (`reports.system.test.js`, `leaderboards.system.test.js`, 44 tests), from endpoint rules written by Amogh Arora (ownership checks, struggling-level rule, competition ranking computed on read). All changes were reviewed by Amogh Arora; `npm test` passes (144 tests).
- **Parent accounts (11/28/2026):** Claude (Anthropic) generated the parent-link migration (`link_parent_to_student`), the parents service and routes, and their system tests (`parents.system.test.js`, 42 tests), from endpoint rules written by Amogh Arora (code format, link checks, settings validation). All changes were reviewed by Amogh Arora; `npm test` passes (186 tests).
- **MVP quest and battle loop (12/8/2026):** Codex (OpenAI) was used to audit the merged dashboard code, turn product decisions into the six-world gameplay specification, implement the quest map and battle UI, add in-browser microphone pitch detection and rhythm timing, write the gameplay database migration, and add automated tests. Edgar Olozagaste-Olea directed the scope and reviewed the changes.
- **Authenticated MVP portals (12/8/2026):** Codex (OpenAI) replaced fixed student/parent/teacher preview data with API-backed role portals, added classroom management, progress reports, parent linking and controls, classroom/global leaderboard interfaces, daily-limit enforcement, routing changes, and automated tests. Edgar Olozagaste-Olea directed the scope and reviewed the changes; the integrated full suite passes 235 tests.
- **Battle audio, listening and resume (12/8/2026):** Claude (Anthropic) switched pitch detection to Pitchy with a room-noise gate, added the reference tone, countdown and 3-second listening window, rhythm count-in, metronome and tap-pattern grading, restored unfinished battles on load, removed the parent sound toggle, wrote the level 4 pattern migration, and wrote the tests (`microphone.test.ts`, `rhythm.test.ts`, `BattleArena.test.tsx`, parent settings tests). Edgar Olozagaste-Olea set the requirements (reference note, countdown, longer listening window, noise handling, accurate pause/resume, removing the sound toggle) and reviewed the changes; the full suite passes 261 tests.
- **Quest variety, tutorial and music (12/8/2026):** Claude (Anthropic) implemented seeded per-round note and tempo variety, sung note sequences, the quest-variety migration, the first-signup tutorial, the background-music system and its placeholder loops (generated in code, original audio), and their tests (`rounds.test.ts`, `Tutorial.test.tsx`, `MusicToggle.test.tsx`, battle sequence test), and checked the battle, tutorial and music in headless Chrome with a simulated microphone. Edgar Olozagaste-Olea set the requirements and reviewed the changes.
- **Loading states, last initial and battle feedback (12/8/2026):** Claude (Anthropic) added the skeleton and page loaders, the last-initial sign-up field, the "stay quiet" banner, scoring step and score reveal, the music volume slider, song picker and eight more generated placeholder loops, and their tests, and checked them in headless Chrome. Edgar Olozagaste-Olea set the requirements and reviewed the changes.
