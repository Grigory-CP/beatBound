# Art credits

## Fantasy UI (current theme)

- **Pack:** Fantasy UI Free by ToffeeCraft ([toffeecraft.itch.io](https://toffeecraft.itch.io))
- **License:** free to use and edit in personal and commercial projects;
  the asset files may not be redistributed or resold on their own.
- **Changes:** sprites cropped from `freefantasy.png` and the dragon health
  bar (`packages/frontend/public/fantasy/`); drawn at 2x scale as 9-slice
  frames by `packages/frontend/src/styles/fantasy-theme.css`.

| File in `public/fantasy/`                           | Source in the pack                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| `board.png`                                         | Wooden board with brass corners                                                |
| `frame.png`                                         | Same board with the inside repainted as parchment                              |
| `plank.png`, `plank-wide.png`                       | Wooden sign planks                                                             |
| `plank-gold.png`, `plank-light.png`                 | `plank.png` recolored gold and lightened                                       |
| `bar-red.png`, `bar.png`, `dragon-head.png`         | Dragon HP bar, cut into a 9-slice bar and the head (`bar.png` recolored brown) |
| `icon-check.png`, `icon-cross.png`, `icon-play.png` | Wooden icon tiles                                                              |
| `card.png`, `card-pressed.png`                      | Drawn for beatBound in the pack's palette                                      |

## UI sprites (earlier purple theme, still used for layout fallbacks and the arrow icon)

- **Pack:** Complete UI Essential Pack (Free), Flat theme
- **Artist:** Crusenho Agus Hennihuno ([crusenho.itch.io](https://crusenho.itch.io))
- **License:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Changes:** a few sprites were cropped to remove transparent padding and
  renamed, and the blue button was recolored purple
  (`packages/frontend/public/ui/`); they are drawn at 3x scale as
  9-slice frames by `packages/frontend/src/styles/pixel-theme.css`.

| File in `public/ui/` | Original sprite                               |
| -------------------- | --------------------------------------------- |
| `panel.png`          | `UI_Flat_InputField01a.png`                   |
| `card.png`           | `UI_Flat_Button01a_3.png` (cropped)           |
| `card-pressed.png`   | `UI_Flat_Button01a_1.png` (cropped)           |
| `button-blue.png`    | `UI_Flat_FrameSlot02a.png`                    |
| `button-purple.png`  | `UI_Flat_FrameSlot02a.png` (recolored purple) |
| `button-orange.png`  | `UI_Flat_FrameSlot03a.png`                    |
| `button-gray.png`    | `UI_Flat_FrameSlot01a.png`                    |
| `banner.png`         | `UI_Flat_Banner03a.png`                       |
| `bar.png`            | `UI_Flat_Bar01a.png`                          |
| `select.png`         | `UI_Flat_Select02a_1.png`                     |
| `icon-check.png`     | `UI_Flat_IconCheck01a.png`                    |
| `icon-cross.png`     | `UI_Flat_IconCross01a.png`                    |
| `icon-play.png`      | `UI_Flat_IconPlay01a.png`                     |
| `icon-arrow.png`     | `UI_Flat_IconArrow01a.png`                    |
| `toggle-on.png`      | `UI_Flat_ToggleOn03a.png`                     |
| `toggle-off.png`     | `UI_Flat_ToggleOff03a.png`                    |

## Monsters, avatars and effects

- **Pack:** Legacy Collection by Luis Zuno (Ansimuz), [ansimuz.itch.io](https://ansimuz.itch.io)
- **License:** CC0 (public domain); credit is not required but given here.
- **Changes:** idle animations cut into horizontal strips, some mirrored so
  monsters face left and avatars face right (`packages/frontend/public/sprites/`).

| File in `public/sprites/`                                                             | Source in the pack                                                                    |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `monster-toad.png`                                                                    | Gothicvania / mutant-toad (idle)                                                      |
| `monster-werewolf.png`                                                                | Gothicvania / WereWolf (idle)                                                         |
| `monster-ghost.png`                                                                   | Gothicvania / Ghost (idle)                                                            |
| `monster-ogre.png`                                                                    | Gothicvania / Ogre (idle)                                                             |
| `monster-skull.png`                                                                   | Gothicvania / Fire-Skull                                                              |
| `monster-demon.png`                                                                   | Gothicvania / demon (idle)                                                            |
| `avatar-pip.png`, `avatar-sunny.png`, `avatar-coral.png`                              | TinyRPG / Top-Down 16-bit fantasy characters (Guy, Blond kid, Pirate Girl), front row |
| `avatar-frog-knight.png`, `avatar-slime.png`, `avatar-wizard.png`, `avatar-mummy.png` | TinyRPG / Battle Sprites / Living Pack 1                                              |
| `avatar-witch.png`, `avatar-treant.png`                                               | TinyRPG / Battle Sprites / Monster Pack                                               |
| `fx-hit.png`, `fx-death.png`                                                          | Explosions and Magic / Hit, EnemyDeath                                                |

## Fonts

- **BoldPixels** by YukiPixels ([yukipixels.itch.io/boldpixels](https://yukipixels.itch.io/boldpixels)),
  headings, buttons and numbers in the game screens. Self-hosted as
  `packages/frontend/src/assets/fonts/boldpixels.woff2` / `.woff` (no font
  service request). License:
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); the font
  files are unchanged. Replaced Pixelify Sans, which was hard to read at
  small sizes.

## Sound effects

- **Pack:** RPG Essentials SFX - Free by Leohpaz ([leohpaz.itch.io/rpg-essentials-sfx-free](https://leohpaz.itch.io/rpg-essentials-sfx-free))
- **License:** free for personal and commercial projects; credit given here.
- **Changes:** converted from WAV to mono 96 kbps MP3 with trailing silence
  trimmed (`packages/frontend/public/sfx/`), played by
  `packages/frontend/src/audio/sfx.ts`.

| File in `public/sfx/`      | Original sound                                  | Plays when                            |
| -------------------------- | ----------------------------------------------- | ------------------------------------- |
| `encounter.mp3`            | `10_Battle_SFX/55_Encounter_02`                 | A battle starts                       |
| `slash.mp3`                | `10_Battle_SFX/22_Slash_04`                     | A round damages the monster           |
| `miss.mp3`                 | `10_Battle_SFX/35_Miss_Evade_02`                | A round does no damage                |
| `impact.mp3`               | `10_Battle_SFX/15_Impact_flesh_02`              | The monster hits back                 |
| `enemy-death.mp3`          | `10_Battle_SFX/69_Enemy_death_01`               | The monster is defeated               |
| `debuff.mp3`               | `8_Buffs_Heals_SFX/21_Debuff_01`                | The battle is lost                    |
| `xp.mp3`                   | `8_Buffs_Heals_SFX/02_Heal_02`                  | XP fills on the summary               |
| `level-up.mp3`             | `8_Buffs_Heals_SFX/16_Atk_buff_04`              | A new level is reached                |
| `pause.mp3`, `unpause.mp3` | `10_UI_Menu_SFX/092_Pause_04`, `098_Unpause_04` | Pause and resume                      |
| `equip.mp3`                | `10_UI_Menu_SFX/070_Equip_10`                   | A new look is saved                   |
| `denied.mp3`               | `10_UI_Menu_SFX/033_Denied_03`                  | A battle action fails                 |
| `confirm.mp3`              | `10_UI_Menu_SFX/013_Confirm_03`                 | Sound effects are turned on (preview) |
| `decline.mp3`, `flee.mp3`  | `029_Decline_09`, `51_Flee_02`                  | Not used yet (spares)                 |

## Music

See `docs/music.md`.
