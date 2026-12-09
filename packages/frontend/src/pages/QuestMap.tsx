import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  Lock,
  Map,
  Music,
  Sparkles,
  Swords
} from "lucide-react";
import { Link } from "react-router-dom";
import { ApiError, apiFetch } from "../api/client";
import type { LevelsResponse } from "../game/types";
import "./QuestMap.css";

export default function QuestMap() {
  const [data, setData] = useState<LevelsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<LevelsResponse>("/api/levels")
      .then((response) => {
        if (active) setData(response);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof ApiError && requestError.status === 401
            ? "Your session ended. Please sign in again."
            : "We couldn't load your quests. Please try again."
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const completed = useMemo(
    () => data?.levels.filter((level) => level.completed).length ?? 0,
    [data]
  );

  if (error) {
    return (
      <main className="quest-state">
        <Music size={44} aria-hidden="true" />
        <h1>Quest map unavailable</h1>
        <p>{error}</p>
        <Link to="/">Return to sign in</Link>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="quest-state" aria-live="polite">
        <Map size={44} aria-hidden="true" />
        <h1>Loading your quest map…</h1>
      </main>
    );
  }

  const xpIntoLevel = data.character.xp % 100;

  return (
    <div className="quest-page">
      <header className="quest-topbar">
        <Link to="/home" className="quest-brand">
          <Music size={23} aria-hidden="true" />
          beatBound
        </Link>
        <nav aria-label="Student">
          <Link to="/home">Dashboard</Link>
          <Link to="/quests" aria-current="page">
            Quests
          </Link>
          <Link to="/home/leaderboards">Leaderboards</Link>
        </nav>
        <div className="quest-level-chip">
          <span>Level {data.character.level}</span>
          <span
            className="quest-xp-meter"
            role="progressbar"
            aria-label="XP toward next level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={xpIntoLevel}
          >
            <span style={{ width: `${xpIntoLevel}%` }} />
          </span>
          <small>{data.character.xp} XP</small>
        </div>
      </header>

      <main className="quest-main">
        <Link to="/home" className="quest-back">
          <ChevronLeft size={18} aria-hidden="true" />
          Dashboard
        </Link>
        <section className="quest-heading" aria-labelledby="quest-title">
          <p>
            <Sparkles size={18} aria-hidden="true" /> Your musical journey
          </p>
          <h1 id="quest-title">Choose your next quest</h1>
          <span>Clear each world to unlock the path ahead.</span>
        </section>

        <ol className="quest-path" aria-label="Music worlds">
          {data.levels.map((level) => {
            const status = level.completed
              ? "completed"
              : level.unlocked
                ? "available"
                : "locked";
            return (
              <li key={level.challenge_id} data-status={status}>
                <div className="quest-connector" aria-hidden="true" />
                <div className="quest-node" aria-hidden="true">
                  {level.completed ? (
                    <Check size={28} />
                  ) : level.unlocked ? (
                    level.level_number
                  ) : (
                    <Lock size={25} />
                  )}
                </div>
                <article className="quest-card">
                  <div className="quest-card-copy">
                    <p>
                      World {level.level_number}
                      {level.is_boss ? " · Boss" : ""}
                    </p>
                    <h2>{level.title}</h2>
                    <span>{level.description}</span>
                  </div>
                  <dl>
                    <div>
                      <dt>Skill</dt>
                      <dd>{level.type === "PITCH" ? "Pitch" : "Rhythm"}</dd>
                    </div>
                    <div>
                      <dt>Rounds</dt>
                      <dd>{level.round_count}</dd>
                    </div>
                    <div>
                      <dt>Reward</dt>
                      <dd>{level.xp_reward} XP</dd>
                    </div>
                  </dl>
                  {level.unlocked ? (
                    <Link
                      to={`/battle/${level.level_number}`}
                      className="quest-play"
                    >
                      <Swords size={18} aria-hidden="true" />
                      {level.completed ? "Replay" : "Start quest"}
                    </Link>
                  ) : (
                    <span className="quest-locked-label">
                      <Lock size={16} aria-hidden="true" />
                      Reach level {level.unlock_level}
                    </span>
                  )}
                  {level.completed && (
                    <small className="quest-best">
                      Best accuracy {Math.round(level.best_accuracy)}%
                    </small>
                  )}
                </article>
              </li>
            );
          })}
        </ol>

        <section className="quest-summary" aria-label="Quest progress">
          <strong>
            {completed} of {data.levels.length} worlds cleared
          </strong>
          <span>{data.character.xp} total XP</span>
        </section>
      </main>
    </div>
  );
}
