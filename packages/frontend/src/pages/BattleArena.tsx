import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock3,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Trophy
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ApiError, apiFetch } from "../api/client";
import { listenForPitch } from "../audio/microphone";
import {
  centsOff,
  frequencyToMidi,
  noteName,
  noteToMidi
} from "../audio/pitch";
import type {
  Battle,
  LevelDetail,
  PitchConfig,
  RhythmConfig,
  TurnResult
} from "../game/types";
import "./BattleArena.css";

type Feedback = { message: string; accuracy: number };

function healthPercent(current: number, maximum: number) {
  return Math.max(0, Math.min(100, (current / maximum) * 100));
}

export default function BattleArena() {
  const { levelNumber } = useParams();
  const [level, setLevel] = useState<LevelDetail | null>(null);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [result, setResult] = useState<TurnResult["level_result"]>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rhythmStart, setRhythmStart] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<LevelDetail>(`/api/levels/${levelNumber}`)
      .then((response) => {
        if (active) setLevel(response);
      })
      .catch(() => {
        if (active) setError("This quest could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [levelNumber]);

  const targetNote = useMemo(() => {
    if (!level || level.type !== "PITCH") return null;
    const notes = (level.config as PitchConfig).target_notes;
    return notes[(battle?.turns ?? 0) % notes.length];
  }, [battle?.turns, level]);

  async function startBattle() {
    if (!level) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    setResult(null);
    try {
      const response = await apiFetch<{ battle: Battle }>("/api/battles", {
        method: "POST",
        body: JSON.stringify({ levelNumber: level.level_number })
      });
      setBattle(response.battle);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError &&
          requestError.code === "time_limit_reached"
          ? "Your daily practice time is complete. Come back tomorrow!"
          : "The battle could not start. Check your connection and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitRound(accuracy: number, message: string) {
    if (!battle) return;
    setBusy(true);
    setError(null);
    try {
      const response = await apiFetch<TurnResult>(
        `/api/battles/${battle.battle_id}/turns`,
        {
          method: "POST",
          body: JSON.stringify({
            accuracy: Math.round(accuracy * 100) / 100,
            score: Math.round(accuracy * 10)
          })
        }
      );
      setBattle(response.battle);
      setResult(response.level_result);
      setFeedback({ accuracy, message });
      setRhythmStart(null);
    } catch {
      setError("That round could not be saved. Please try it again.");
    } finally {
      setBusy(false);
    }
  }

  async function checkPitch() {
    if (!level || !targetNote) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const frequency = await listenForPitch(
        (level.config as PitchConfig).hold_time_ms
      );
      const midi = frequency ? frequencyToMidi(frequency) : null;
      const targetMidi = noteToMidi(targetNote);
      if (frequency === null || midi === null || targetMidi === null) {
        await submitRound(0, "No steady note was detected.");
        return;
      }
      const cents = centsOff(frequency, targetMidi) ?? 200;
      const tolerance = (level.config as PitchConfig).tolerance_cents;
      const accuracy = Math.max(0, 100 - (Math.abs(cents) / tolerance) * 30);
      const direction = cents > 5 ? "sharp" : cents < -5 ? "flat" : "on pitch";
      await submitRound(
        accuracy,
        `Heard ${noteName(midi)} · ${Math.abs(Math.round(cents))} cents ${direction}`
      );
    } catch {
      setError("Microphone access is required for pitch quests.");
      setBusy(false);
    }
  }

  function startRhythmRound() {
    setFeedback(null);
    setRhythmStart(performance.now());
  }

  async function tapRhythm() {
    if (!level || rhythmStart === null) return;
    const config = level.config as RhythmConfig;
    const beatDuration = 60_000 / config.tempo_bpm;
    const elapsed = performance.now() - rhythmStart;
    const remainder = elapsed % beatDuration;
    const errorMs = Math.min(remainder, beatDuration - remainder);
    const accuracy = Math.max(
      0,
      100 - (errorMs / config.timing_window_ms) * 30
    );
    await submitRound(accuracy, `${Math.round(errorMs)} ms from the beat`);
  }

  async function changeStatus(action: "pause" | "resume") {
    if (!battle) return;
    setBusy(true);
    try {
      const response = await apiFetch<{ battle: Battle }>(
        `/api/battles/${battle.battle_id}/${action}`,
        { method: "POST" }
      );
      setBattle(response.battle);
    } catch {
      setError(`The battle could not ${action}.`);
    } finally {
      setBusy(false);
    }
  }

  if (error && !level) {
    return <BattleState message={error} />;
  }
  if (!level) return <BattleState message="Loading battle…" />;

  return (
    <div className="battle-page">
      <header className="battle-header">
        <Link to="/quests">
          <ArrowLeft size={19} aria-hidden="true" /> Quest map
        </Link>
        <div>
          <span>World {level.level_number}</span>
          <strong>{level.title}</strong>
        </div>
        <span className="battle-rounds">
          <Clock3 size={18} aria-hidden="true" />
          {battle
            ? `Round ${Math.min(battle.turns + 1, level.round_count)}`
            : level.round_count}{" "}
          / {level.round_count}
        </span>
      </header>

      <main className="battle-main">
        {!battle ? (
          <section className="battle-intro">
            <span className="battle-intro-icon">
              <Swords size={54} aria-hidden="true" />
            </span>
            <p>
              {level.is_boss
                ? "Boss quest"
                : `${level.type.toLowerCase()} quest`}
            </p>
            <h1>{level.title}</h1>
            <span>{level.description}</span>
            <ul>
              <li>{level.round_count} rounds</li>
              <li>70% average accuracy to clear</li>
              <li>{level.xp_reward} XP on first clear</li>
            </ul>
            <button type="button" onClick={startBattle} disabled={busy}>
              <Play size={19} aria-hidden="true" />
              {busy ? "Starting…" : "Start battle"}
            </button>
          </section>
        ) : battle.status === "COMPLETED" ? (
          <BattleResult
            battle={battle}
            result={result}
            onReplay={startBattle}
            busy={busy}
          />
        ) : (
          <>
            <section className="battle-stage" aria-label="Battle status">
              <HealthBar
                label="You"
                current={battle.player_health}
                maximum={battle.player_max_health}
              />
              <div className="battle-versus">
                <Shield size={58} aria-hidden="true" />
                <span>VS</span>
                <div className="battle-enemy" aria-hidden="true">
                  {level.is_boss ? "🐉" : level.type === "PITCH" ? "👺" : "👹"}
                </div>
              </div>
              <HealthBar
                label={battle.enemy.name}
                current={battle.enemy_health}
                maximum={battle.enemy.max_health}
                enemy
              />
            </section>

            <section className="battle-task" aria-live="polite">
              {battle.status === "PAUSED" ? (
                <>
                  <Pause size={42} aria-hidden="true" />
                  <h1>Battle paused</h1>
                  <button
                    type="button"
                    onClick={() => changeStatus("resume")}
                    disabled={busy}
                  >
                    <Play size={18} aria-hidden="true" /> Resume
                  </button>
                </>
              ) : level.type === "PITCH" ? (
                <>
                  <p>Sing or play this note</p>
                  <h1 className="battle-target-note">{targetNote}</h1>
                  <button type="button" onClick={checkPitch} disabled={busy}>
                    <Mic size={19} aria-hidden="true" />
                    {busy ? "Listening…" : "Check my note"}
                  </button>
                </>
              ) : (
                <>
                  <p>Find the pulse</p>
                  <h1>{(level.config as RhythmConfig).tempo_bpm} BPM</h1>
                  {rhythmStart === null ? (
                    <button type="button" onClick={startRhythmRound}>
                      <Play size={19} aria-hidden="true" /> Start pulse
                    </button>
                  ) : (
                    <>
                      <span className="battle-rhythm-help">
                        Tap when the circle grows.
                      </span>
                      <button
                        type="button"
                        className="battle-tap"
                        style={{
                          animationDuration: `${60_000 / (level.config as RhythmConfig).tempo_bpm}ms`
                        }}
                        onClick={tapRhythm}
                        disabled={busy}
                      >
                        TAP
                      </button>
                    </>
                  )}
                </>
              )}

              {feedback && (
                <p className="battle-feedback">
                  <strong>{Math.round(feedback.accuracy)}% accurate</strong>
                  {feedback.message}
                </p>
              )}
              {error && <p className="battle-error">{error}</p>}
            </section>

            {battle.status === "ACTIVE" && (
              <button
                type="button"
                className="battle-pause"
                onClick={() => changeStatus("pause")}
                disabled={busy}
              >
                <Pause size={17} aria-hidden="true" /> Pause and save
              </button>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function HealthBar({
  label,
  current,
  maximum,
  enemy = false
}: {
  label: string;
  current: number;
  maximum: number;
  enemy?: boolean;
}) {
  return (
    <div className="battle-health" data-enemy={enemy}>
      <p>
        <strong>{label}</strong>
        <span>{current} HP</span>
      </p>
      <span
        className="battle-health-track"
        role="progressbar"
        aria-label={`${label} health`}
        aria-valuemin={0}
        aria-valuemax={maximum}
        aria-valuenow={current}
      >
        <span style={{ width: `${healthPercent(current, maximum)}%` }} />
      </span>
    </div>
  );
}

function BattleResult({
  battle,
  result,
  onReplay,
  busy
}: {
  battle: Battle;
  result: TurnResult["level_result"];
  onReplay: () => void;
  busy: boolean;
}) {
  const won = battle.outcome === "WON";
  return (
    <section className="battle-result" data-won={won}>
      <Trophy size={60} aria-hidden="true" />
      <p>{won ? "Quest cleared" : "Keep practicing"}</p>
      <h1>{won ? "You won!" : "Almost there!"}</h1>
      <span>
        Final accuracy <strong>{Math.round(battle.accuracy)}%</strong>
      </span>
      {result?.xp_gained ? <b>+{result.xp_gained} XP</b> : null}
      <div>
        <Link to="/quests">Return to quest map</Link>
        <button type="button" onClick={onReplay} disabled={busy}>
          <RotateCcw size={17} aria-hidden="true" /> Replay
        </button>
      </div>
    </section>
  );
}

function BattleState({ message }: { message: string }) {
  return (
    <main className="battle-state">
      <Swords size={46} aria-hidden="true" />
      <h1>{message}</h1>
      <Link to="/quests">Return to quest map</Link>
    </main>
  );
}
