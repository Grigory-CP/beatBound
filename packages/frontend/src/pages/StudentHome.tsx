import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  Lock,
  LogOut,
  Music,
  Target,
  Trophy
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import LookPicker, { type Look } from "../components/LookPicker";
import Sprite from "../components/Sprite";
import NoteGlyph from "../components/NoteGlyph";
import PixelIcon from "../components/PixelIcon";
import Skeleton from "../components/Skeleton";
import { avatarFor, titleFor } from "../game/cosmetics";
import type { LevelsResponse, QuestLevel } from "../game/types";
import type { StudentReportResponse } from "../portals/types";
import "./StudentHome.css";

interface StudentHomeProps {
  displayName: string;
  onLogout: () => void;
}

interface ClassroomMine {
  classroom: {
    class_id: number;
    name: string;
    teacher_name: string;
    parent_link_code: string;
  };
}

export default function StudentHome({
  displayName,
  onLogout
}: StudentHomeProps) {
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const [levels, setLevels] = useState<LevelsResponse | null>(null);
  const [report, setReport] = useState<StudentReportResponse | null>(null);
  const [classroom, setClassroom] = useState<ClassroomMine["classroom"] | null>(
    null
  );
  const [error, setError] = useState(false);
  // "Choose my look" from a level-up opens the picker via ?look=1.
  const location = useLocation();
  const navigate = useNavigate();
  const [pickingLook, setPickingLook] = useState(
    new URLSearchParams(location.search).has("look")
  );

  function closeLook() {
    setPickingLook(false);
    if (location.search) navigate("/home", { replace: true });
  }

  function saveLook(look: Look) {
    setLevels((current) =>
      current
        ? { ...current, character: { ...current.character, ...look } }
        : current
    );
    closeLook();
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<LevelsResponse>("/api/levels"),
      apiFetch<StudentReportResponse>("/api/reports/me"),
      apiFetch<ClassroomMine>("/api/classrooms/mine")
    ])
      .then(([levelResponse, reportResponse, classroomResponse]) => {
        if (!active) return;
        setLevels(levelResponse);
        setReport(reportResponse);
        setClassroom(classroomResponse.classroom);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Until the data arrives, gray placeholder blocks stand in for numbers
  // (never a misleading 0 or "Play quest" label).
  const loading = !error && (!levels || !report || !classroom);
  const completed =
    levels?.levels.filter((level) => level.completed).length ?? 0;
  const nextQuest = levels?.levels.find(
    (level) => level.unlocked && !level.completed
  );

  return (
    <div className="student-home theme-student">
      <TopBar
        displayName={displayName}
        initial={firstName.charAt(0).toUpperCase()}
        onLogout={onLogout}
      />

      <main className="sh-main">
        <section className="sh-hero" aria-labelledby="sh-hero-title">
          <div className="sh-hero-text">
            <p className="sh-eyebrow sh-eyebrow-brand">
              {levels ? (
                `Level ${levels.character.level} · ${levels.character.xp} XP`
              ) : (
                <Skeleton width={150} height={14} />
              )}
            </p>
            <h1 id="sh-hero-title">Let&rsquo;s make music, {firstName}!</h1>
            <p className="sh-hero-sub">
              Clear quests with 70% accuracy to earn XP and unlock the next
              world.
            </p>
            {levels ? (
              <Link to="/quests" className="sh-button-primary sh-fade-in">
                <PixelIcon name="play" />
                {nextQuest ? `Play ${nextQuest.title}` : "Open quest map"}
              </Link>
            ) : (
              <Skeleton
                className="sh-button-skeleton"
                width={220}
                height={50}
                radius={14}
              />
            )}
          </div>
          <NoteGlyph className="sh-hero-note" />
          <CharacterProgress
            levels={levels}
            onChangeLook={() => setPickingLook(true)}
          />
          {loading && (
            <span className="sr-only" role="status">
              Loading your progress…
            </span>
          )}
        </section>

        {error && (
          <p className="sh-data-error">
            Your latest progress could not be loaded. Try refreshing the page.
          </p>
        )}

        <section className="sh-adventure" aria-labelledby="sh-moves-title">
          <div className="sh-section-head">
            <div>
              <p className="sh-eyebrow">Your adventure</p>
              <h2 id="sh-moves-title">Quest worlds</h2>
            </div>
            <Link to="/quests" className="sh-link">
              View quest map
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          {levels ? (
            <ul className="sh-moves sh-fade-in">
              {levels.levels.slice(0, 4).map((level) => (
                <QuestCard key={level.challenge_id} level={level} />
              ))}
            </ul>
          ) : (
            <ul className="sh-moves" role="status" aria-label="Loading quests">
              {[0, 1, 2, 3].map((index) => (
                <li key={index}>
                  <div className="sh-move sh-move-skeleton">
                    <Skeleton width={48} height={48} radius={14} />
                    <Skeleton width="40%" height={12} />
                    <Skeleton width="75%" height={20} />
                    <Skeleton width="90%" height={13} />
                    <Skeleton width="55%" height={13} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="sh-panels">
          <section className="sh-panel" aria-labelledby="sh-progress-title">
            <div className="sh-panel-head">
              <h2 id="sh-progress-title">Quest progress</h2>
              <span className="sh-panel-meta">
                {levels ? (
                  `${completed} of 6 cleared`
                ) : (
                  <Skeleton width={90} height={14} />
                )}
              </span>
            </div>
            <div className="sh-real-progress">
              <span
                role="progressbar"
                aria-label="Worlds cleared"
                aria-valuemin={0}
                aria-valuemax={6}
                aria-valuenow={completed}
              >
                <span style={{ width: `${(completed / 6) * 100}%` }} />
              </span>
              <dl>
                <div>
                  <dt>Average accuracy</dt>
                  <dd>
                    {report ? (
                      `${Math.round(report.report.average_accuracy)}%`
                    ) : (
                      <Skeleton width={60} height={26} />
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Battles won</dt>
                  <dd>
                    {report ? (
                      report.report.battles_won
                    ) : (
                      <Skeleton width={40} height={26} />
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="sh-panel" aria-labelledby="sh-class-title">
            <div className="sh-panel-head">
              <h2 id="sh-class-title">Your classroom</h2>
              <Link to="/home/leaderboards" className="sh-link">
                Leaderboard
              </Link>
            </div>
            <div className="sh-classroom-card">
              <span aria-hidden="true">
                <Trophy size={28} />
              </span>
              <div>
                {classroom ? (
                  <>
                    <strong>{classroom.name}</strong>
                    <small>Teacher: {classroom.teacher_name}</small>
                    <small>Parent code: {classroom.parent_link_code}</small>
                  </>
                ) : (
                  <>
                    <Skeleton width={160} height={18} />
                    <Skeleton width={120} height={12} />
                    <Skeleton width={140} height={12} />
                  </>
                )}
              </div>
              <Link to="/home/leaderboards">
                View ranks <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </main>

      {pickingLook && levels && (
        <LookPicker
          level={levels.character.level}
          current={{
            avatar: avatarFor(levels.character.avatar).id,
            title: titleFor(levels.character.title).id
          }}
          onClose={closeLook}
          onSaved={saveLook}
        />
      )}

      <footer className="sh-footer">
        <div className="sh-footer-inner">
          <p>
            <strong>beatBound</strong>
            <span>Music learning that moves with you.</span>
          </p>
          <button
            type="button"
            className="sh-button-outline"
            onClick={onLogout}
          >
            Log out
          </button>
        </div>
      </footer>
    </div>
  );
}

function TopBar({
  displayName,
  initial,
  onLogout
}: {
  displayName: string;
  initial: string;
  onLogout: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    function onClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [menuOpen]);

  return (
    <header className="sh-topbar">
      <div className="sh-topbar-inner">
        <span className="sh-brand">
          <span className="sh-brand-tile" aria-hidden="true">
            <Music size={22} />
          </span>
          beatBound
        </span>
        <nav className="sh-nav" aria-label="Student">
          <Link to="/home" aria-current="page">
            Dashboard
          </Link>
          <Link to="/quests">Quests</Link>
          <Link to="/home/leaderboards">Leaderboards</Link>
        </nav>
        <div className="sh-topbar-right">
          <div className="sh-account" ref={menuRef}>
            <button
              type="button"
              className="sh-avatar"
              aria-label={`Account menu for ${displayName}`}
              aria-expanded={menuOpen}
              aria-controls="sh-account-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {initial}
            </button>
            {menuOpen && (
              <div id="sh-account-menu" className="sh-account-menu">
                <p>{displayName}</p>
                <button type="button" onClick={onLogout}>
                  <LogOut size={18} aria-hidden="true" />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function CharacterProgress({
  levels,
  onChangeLook
}: {
  levels: LevelsResponse | null;
  onChangeLook: () => void;
}) {
  const xp = levels?.character.xp ?? 0;
  const xpIntoLevel = xp % 100;
  const avatar = avatarFor(levels?.character.avatar);
  const title = titleFor(levels?.character.title);
  return (
    <div className="sh-goal">
      <div className="sh-goal-mascot">
        {levels ? (
          <Sprite sheet={avatar.sheet} height={104} label={avatar.name} />
        ) : (
          <Skeleton width={90} height={104} radius={12} />
        )}
      </div>
      <div className="sh-goal-text">
        <p className="sh-goal-label">
          {levels ? title.name : "Character progress"}
        </p>
        <p className="sh-goal-value">
          {levels ? (
            `Level ${levels.character.level} · ${xp} XP`
          ) : (
            <Skeleton width={140} height={22} />
          )}
        </p>
        <span
          className="sh-meter"
          role="progressbar"
          aria-label="XP toward next level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={xpIntoLevel}
        >
          <span style={{ width: `${xpIntoLevel}%` }} />
        </span>
        {levels && (
          <button
            type="button"
            className="sh-change-look"
            onClick={onChangeLook}
          >
            Change my look
          </button>
        )}
      </div>
    </div>
  );
}

function QuestCard({ level }: { level: QuestLevel }) {
  const icon = level.completed ? (
    <PixelIcon name="check" />
  ) : level.unlocked ? (
    level.type === "PITCH" ? (
      <Music size={24} />
    ) : (
      <Target size={24} />
    )
  ) : (
    <Lock size={22} />
  );

  const content = (
    <>
      <span className="sh-move-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="sh-move-eyebrow">
        {level.completed
          ? "Cleared"
          : level.is_boss
            ? "Boss"
            : `World ${level.level_number}`}
      </span>
      <span className="sh-move-title">{level.title}</span>
      <span className="sh-move-sub">{level.description}</span>
      <span className="sh-move-foot">
        {level.unlocked ? (
          <>
            {level.round_count} rounds
            <ChevronRight size={20} aria-hidden="true" />
          </>
        ) : (
          <>
            Reach level {level.unlock_level}
            <Lock size={18} aria-hidden="true" />
          </>
        )}
      </span>
    </>
  );

  return (
    <li>
      {level.unlocked ? (
        <Link
          to={`/battle/${level.level_number}`}
          className="sh-move"
          data-kind={level.type === "PITCH" ? "next" : "practice"}
        >
          {content}
        </Link>
      ) : (
        <div className="sh-move is-locked" data-kind="review">
          {content}
        </div>
      )}
    </li>
  );
}
