import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import AppHeader, { type AppNavItem } from "./AppHeader";

export interface StudentCharacter {
  level: number;
  xp: number;
  avatar?: string | null;
}

const STUDENT_NAV: AppNavItem[] = [
  { label: "Dashboard", to: "/home", end: true },
  { label: "Quests", to: "/quests", alsoActiveOn: ["/battle"] },
  { label: "Leaderboards", to: "/home/leaderboards" }
];

interface StudentHeaderProps {
  displayName?: string;
  /** undefined: load it here; null: the page is still loading it. */
  character?: StudentCharacter | null;
  onLogout?: () => void;
  /** Shown in the profile menu when the page has it. */
  parentCode?: string | null;
}

/** The student top bar: tabs, level and XP, and the avatar menu. */
export default function StudentHeader({
  displayName,
  character,
  onLogout,
  parentCode
}: StudentHeaderProps) {
  const [loaded, setLoaded] = useState<StudentCharacter | null>(null);
  const shown = character === undefined ? loaded : character;

  useEffect(() => {
    if (character !== undefined) return;
    let active = true;
    apiFetch<{ character: StudentCharacter }>("/api/characters/me")
      .then((response) => {
        if (active) setLoaded(response.character);
      })
      .catch(() => {
        // The level chip simply stays empty.
      });
    return () => {
      active = false;
    };
  }, [character]);

  return (
    <AppHeader
      items={STUDENT_NAV}
      navLabel="Student"
      homeTo="/home"
      displayName={displayName}
      avatar={shown ? (shown.avatar ?? "pip") : null}
      onLogout={onLogout}
      extra={<LevelChip character={shown} />}
      menuExtra={
        parentCode ? (
          <p className="app-menu-code">
            <small>Parent code</small>
            <strong>{parentCode}</strong>
          </p>
        ) : undefined
      }
    />
  );
}

function LevelChip({ character }: { character: StudentCharacter | null }) {
  const intoLevel = character ? character.xp % 100 : 0;
  return (
    <div className="app-level" aria-busy={!character}>
      <span className="app-level-top">
        <strong>Lv {character ? character.level : "–"}</strong>
        <small>{character ? `${intoLevel}/100 XP` : "XP"}</small>
      </span>
      <span
        className="app-level-bar"
        role="progressbar"
        aria-label="Level progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={intoLevel}
      >
        <span style={{ width: `${intoLevel}%` }} />
      </span>
    </div>
  );
}
