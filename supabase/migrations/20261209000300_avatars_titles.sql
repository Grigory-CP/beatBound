-- XP unlocks: each character has a chosen avatar and leaderboard title.
-- Which avatars and titles a level unlocks is defined in the backend
-- (src/services/characters.service.js), which validates every change; these
-- columns only store the student's current choice. Everyone starts with a
-- level-1 avatar and the "Newcomer" title.
alter table public.characters
  add column if not exists avatar text not null default 'pip'
    check (char_length(avatar) between 1 and 40),
  add column if not exists title text not null default 'newcomer'
    check (char_length(title) between 1 and 40);
