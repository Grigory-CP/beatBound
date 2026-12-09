# beatBound MVP gameplay

This document is the source of truth for the first playable release. It keeps
the game small enough to finish and test while preserving the pitch-and-rhythm
learning loop that makes beatBound distinct.

## Core loop

1. A student opens the quest map and selects the first unlocked world.
2. The level presents one music task per round.
3. Pitch levels grade sung or played notes. Rhythm levels grade timed taps.
4. A regular level lasts 6 rounds. A boss level lasts 10 rounds.
5. Average accuracy of 70% or higher defeats the enemy and clears the level.
6. The first clear awards 100 XP. Replays can improve score and accuracy but
   do not award the same XP again.
7. Every 100 XP raises the character one level and unlocks the next world.

Damage follows accuracy. The monster's health is the accuracy still needed
for a 70% average over all of the quest's rounds: 70% every round defeats it
on the last round, and better rounds defeat it sooner (100% every round wins
in round 5 of 6). The player's health is the accuracy that can still be lost;
it runs out only when a 70% average can no longer be reached, which ends the
battle early as a loss. After a battle the summary shows accuracy, rounds,
score and XP gained; a level-up pop-up lists new avatars and titles, a "Next
world" button leads on, and beating World 6 shows a finale.

## Round flow

- **Pitch:** "Hear the note" plays the target note. "Check my note" counts down
  3 seconds (measuring room noise), then listens for 3 seconds. The student
  must hold the note for the quest's hold time; any octave of the target note
  counts. Silence or a note that is too short asks for a retry and does not
  use the round.
- **Rhythm:** "Hear the rhythm" previews the pattern after a four-click
  count-in. "Start round" plays the count-in and metronome; the student taps
  the pattern (button or space bar). Missed beats score 0 and extra taps cost
  10 points each.
- **Pause:** a paused or interrupted battle is restored with the same round
  and health when the student returns to that world.
- **Sound** is always on; parents can set a daily time limit only.
- **Music:** each kind of screen has a looping track (see `docs/music.md`).
- **Tutorial:** new students see a three-step tutorial with a microphone
  check right after signing up.
- **Monsters and avatars:** each world has its own monster (Off-Key Toad,
  Off-Beat Werewolf, Echo Wraith, Ruins Ogre, Tempo Skull, Moonlight Demon).
  Students fight as an avatar; levels 2 to 7 unlock more avatars and
  leaderboard titles.

## Quest sequence

| Level | World           | Type       | Rounds | Content per round                                   | First-clear reward |
| ----- | --------------- | ---------- | -----: | --------------------------------------------------- | -----------------: |
| 1     | Warm-Up Meadow  | Pitch      |      6 | One note: C4, D4 or E4                              |             100 XP |
| 2     | Note Forest     | Rhythm     |      6 | Four steady beats at 60, 70 or 80 BPM               |             100 XP |
| 3     | Echo Cavern     | Pitch boss |     10 | Two-note run from C4, E4, G4, C5                    |             100 XP |
| 4     | Rhythm Ruins    | Rhythm     |      6 | Beat-and pairs at 70, 80 or 90 BPM                  |             100 XP |
| 5     | Tempo Tower     | Rhythm     |      6 | Eighth notes at 90, 100 or 110 BPM                  |             100 XP |
| 6     | Moonlight Stage | Pitch boss |     10 | Three-note run of the C major scale (C4 through C5) |             100 XP |

Each round's notes or tempo are picked from the pool with a generator seeded
by the battle id and round number: battles differ, but a round stays the same
after a refresh or pause. Sequences are stepwise runs of neighbouring notes,
going up or down, sung one note per click and graded note by note (a missed
note scores 0).

## MVP product scope

Included:

- Student dashboard, quest map, pitch/rhythm battles, XP progression
- Classroom and global leaderboards
- Teacher classrooms, rosters, pause/resume support, and progress reports
- Parent progress view and a daily time-limit control (game sound is always on)
- Role-based authentication and deployed frontend/backend

Deferred until after the MVP:

- Friends, focus mode, assignments, collections/cosmetics
- Streaks, badges, stars, and random rewards
- Teacher-authored challenges

## Completion rule

The MVP is complete when a new student can log in, play all six worlds in
order, see XP and progress persist after refresh, and appear in the classroom
leaderboard; a teacher can inspect that progress; and a linked parent can view
progress and set a daily time limit.
