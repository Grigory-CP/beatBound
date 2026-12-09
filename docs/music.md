# Background music

beatBound plays a looping song for each kind of screen, and players can pick
one of three songs per screen from the music button (bottom-left corner).
Each song is one MP3 in `packages/frontend/public/music/`. To change a song,
replace its file with another MP3 **of the same name**; to rename it in the
picker, edit its title in `MUSIC_LIBRARY` in
`packages/frontend/src/audio/music.ts`.

| Screen                                     | Files                                             | Picker titles                             |
| ------------------------------------------ | ------------------------------------------------- | ----------------------------------------- |
| Start page, log-in, sign-up, tutorial      | `lobby-1.mp3`, `lobby-2.mp3`, `lobby-3.mp3`       | Morning Melody, Sunny Steps, Pixel Parade |
| Student dashboard, leaderboards, quest map | `student-1.mp3`, `student-2.mp3`, `student-3.mp3` | Quest Bounce, Level Up, Hometown Groove   |
| Battle screen                              | `battle-1.mp3`, `battle-2.mp3`, `battle-3.mp3`    | Boss Rush, Monster March, Final Stand     |
| Teacher and parent pages                   | `calm-1.mp3`, `calm-2.mp3`, `calm-3.mp3`          | Quiet Study, Soft Focus, Evening Notes    |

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
- The music button in the bottom-left corner opens a panel with mute, a
  volume slider and the song picker for the current screen. All three are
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

| File            | Title       | Artist         | Source         | License       |
| --------------- | ----------- | -------------- | -------------- | ------------- |
| `lobby-1.mp3`   | Placeholder | beatBound team | Generated loop | Original work |
| `lobby-2.mp3`   | Placeholder | beatBound team | Generated loop | Original work |
| `lobby-3.mp3`   | Placeholder | beatBound team | Generated loop | Original work |
| `student-1.mp3` | Placeholder | beatBound team | Generated loop | Original work |
| `student-2.mp3` | Placeholder | beatBound team | Generated loop | Original work |
| `student-3.mp3` | Placeholder | beatBound team | Generated loop | Original work |
| `battle-1.mp3`  | Placeholder | beatBound team | Generated loop | Original work |
| `battle-2.mp3`  | Placeholder | beatBound team | Generated loop | Original work |
| `battle-3.mp3`  | Placeholder | beatBound team | Generated loop | Original work |
| `calm-1.mp3`    | Placeholder | beatBound team | Generated loop | Original work |
| `calm-2.mp3`    | Placeholder | beatBound team | Generated loop | Original work |
| `calm-3.mp3`    | Placeholder | beatBound team | Generated loop | Original work |
