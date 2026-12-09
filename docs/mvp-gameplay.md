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

Health is feedback for the battle presentation; the result is determined at
the configured round limit. A passing average reduces enemy health to zero,
while a failing average reduces player health to zero.

## Quest sequence

| Level | World           | Type       | Rounds | Content                     | First-clear reward |
| ----- | --------------- | ---------- | -----: | --------------------------- | -----------------: |
| 1     | Warm-Up Meadow  | Pitch      |      6 | Match C4                    |             100 XP |
| 2     | Note Forest     | Rhythm     |      6 | Four steady beats at 60 BPM |             100 XP |
| 3     | Echo Cavern     | Pitch boss |     10 | Match C4, E4, and G4        |             100 XP |
| 4     | Rhythm Ruins    | Rhythm     |      6 | Off-beat pattern at 80 BPM  |             100 XP |
| 5     | Tempo Tower     | Rhythm     |      6 | Faster pattern at 100 BPM   |             100 XP |
| 6     | Moonlight Stage | Pitch boss |     10 | Match C4 through C5         |             100 XP |

## MVP product scope

Included:

- Student dashboard, quest map, pitch/rhythm battles, XP progression
- Classroom and global leaderboards
- Teacher classrooms, rosters, pause/resume support, and progress reports
- Parent progress view and a daily time-limit control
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
