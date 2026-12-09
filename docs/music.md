# Background music

beatBound plays one looping track per kind of screen. Each track is a single
MP3 in `packages/frontend/public/music/`. To change a song, replace the file
with another MP3 **of the same name**; no code changes are needed.

| File          | Plays on                                               |
| ------------- | ------------------------------------------------------ |
| `lobby.mp3`   | Start page, log-in, sign-up and the first-run tutorial |
| `student.mp3` | Student dashboard, leaderboards and the quest map      |
| `battle.mp3`  | Battle screen                                          |
| `calm.mp3`    | Every teacher and parent page                          |

The current files are placeholder loops generated for this project (original
audio, no license needed). Replace them before the final demo if better songs
are found.

## File requirements

- MP3, 128 kbps or lower, mono or stereo, ideally under 2 MB.
- Made to loop: the end should flow back into the start without a gap.
- Moderate loudness; the game plays music at 35% volume.
- A license that allows use in this project. Record the title, artist,
  source and license of every track in the table below.

## How it behaves

- Music starts after the first click or key press (browsers block sound
  before that), and crossfades when the screen changes.
- The music button in the bottom-left corner mutes it; the choice is
  remembered on that device.
- Battles: the music is lowered under "Hear the note", and fades out while the
  microphone listens (so the song is not graded as the student's voice) and
  during rhythm previews and rounds (a song at another tempo would throw off
  the count). It fades back in afterwards.

## Free music sources

- Pixabay Music (pixabay.com/music): free to use, no attribution required.
- Incompetech (incompetech.com): Kevin MacLeod, CC BY 4.0 (credit required).
- FreePD (freepd.com): public domain.
- OpenGameArt (opengameart.org): game loops; check each track's license.
- YouTube Audio Library (studio.youtube.com): only tracks marked for free use;
  ordinary YouTube uploads are usually not licensed for reuse.

## Credits

| File          | Title       | Artist         | Source         | License       |
| ------------- | ----------- | -------------- | -------------- | ------------- |
| `lobby.mp3`   | Placeholder | beatBound team | Generated loop | Original work |
| `student.mp3` | Placeholder | beatBound team | Generated loop | Original work |
| `battle.mp3`  | Placeholder | beatBound team | Generated loop | Original work |
| `calm.mp3`    | Placeholder | beatBound team | Generated loop | Original work |
