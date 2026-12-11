# beatBound class diagrams

Last updated: [DIAGRAM_DATE]

The diagram source file (draw.io, `.drawio`) lives in [`design/umls/`](../design/umls/), next to the exported images below. Edit it in draw.io or the VS Code Draw.io Integration extension and export the PNGs again after a change. SRD section 5.3 describes each diagram in more detail.

## Consolidated class diagram

![Consolidated class diagram](<../design/umls/beatBound_class_diagram(TE3).png>)

_The whole persisted data model in one diagram: users and roles, classrooms, reports, challenges, characters and battles._

## Use case diagram

![Use case diagram](../design/umls/beatBound_use_case_diagram_v2.png)

_Students are the only role that plays the game; teachers and parents monitor progress._

## Diagrams by area

![Users and classrooms](../design/umls/beatbound_uml_1_users_classrooms.png)

_1. Users and classrooms: the abstract `User` with `Student`, `Teacher` and `Parent`; teachers manage classrooms, classrooms enroll students, parents are guardians, and each student has `GameSettings`._

![Reports and leaderboards](../design/umls/beatbound_uml_2_reports_leaderboards.png)

_2. Reports and leaderboards: one `StudentReport` per student, one `ClassroomReport` per classroom, and the `GlobalLeaderboard` that ranks classrooms._

![Friends](../design/umls/beatbound_uml_3_friends.png)

_3. Friends: a `Friendship` between two students with a pending, accepted or declined status (designed, not built in the MVP)._

![Progression and levels](../design/umls/beatbound_uml_4_progression_levels.png)

_4. Progression and levels: one `LevelProgress` per `Challenge` (abstract, with `PitchChallenge` and `RhythmChallenge`), and the student's `Character` with health and XP._

![Battle](../design/umls/beatbound_uml_5_battle.png)

_5. Battle: a `Battle` runs one challenge, pits the student's character against an enemy, uses the `PitchAnalyzer`, tracks a `BattleStatus` and updates the student's report._
