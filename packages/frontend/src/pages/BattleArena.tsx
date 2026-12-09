import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from "react";
import {
  ArrowLeft,
  Clock3,
  Ear,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Volume2,
  VolumeX
} from "lucide-react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ApiError, apiFetch } from "../api/client";
import {
  CaptureCancelled,
  capturePitch,
  openMicrophone,
  type MicrophoneSession
} from "../audio/microphone";
import {
  centsOff,
  centsOffAnyOctave,
  frequencyToMidi,
  noteName,
  noteToMidi
} from "../audio/pitch";
import { duckMusic, releaseMusic } from "../audio/music";
import { holdSfx, playSfx, preloadSfx, releaseSfx } from "../audio/sfx";
import {
  audioContext,
  heardAt,
  playClick,
  playNote,
  playNotes,
  scheduleClick,
  stopClicks
} from "../audio/tones";
import {
  beatMs,
  COUNT_IN_BEATS,
  gradeTaps,
  metronomeBeats
} from "../game/rhythm";
import {
  patternAtTempo,
  pitchRoundNotes,
  rhythmRoundPattern,
  rhythmRoundTempo
} from "../game/rounds";
import type {
  Battle,
  LevelDetail,
  PitchConfig,
  RhythmConfig,
  TurnResult
} from "../game/types";
import PageLoader from "../components/PageLoader";
import PixelIcon from "../components/PixelIcon";
import Sprite from "../components/Sprite";
import StudentHeader, {
  type StudentCharacter
} from "../components/StudentHeader";
import {
  avatarFor,
  levelForXp,
  unlocksBetween,
  type Avatar
} from "../game/cosmetics";
import { EFFECTS, monsterFor, type Monster } from "../game/monsters";
import { PHONE_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import "./BattleArena.css";

type Feedback = { message: string; accuracy: number };

type CaptureState =
  | { phase: "idle" }
  | { phase: "countdown"; seconds: number }
  | {
      phase: "listening";
      segment: number;
      progress: number;
      meter: number;
      note: string | null;
    };

type RhythmState =
  | { phase: "idle" }
  | { phase: "preview" | "countin" | "playing"; count: number | null };

/** Countdown length, room-noise sample and listening window (ms). */
export const PITCH_COUNTDOWN_SECONDS = 3;
const ROOM_SAMPLE_MS = 800;
/** Room noise is measured after the music has faded out. */
const MUSIC_FADE_MS = 500;
export const PITCH_LISTEN_MS = 3000;
const REFERENCE_NOTE_MS = 1500;
/** In a sequence, each note's window is its hold time plus this much. */
const SEQUENCE_EXTRA_MS = 1000;
const SEQUENCE_PREVIEW_NOTE_MS = 700;

/** "Scoring…" stays up at least this long, so the step is visible. */
export const SCORING_MIN_MS = 600;
/** How long the round's score is shown before the next round appears. */
export const REVEAL_MS = 2200;
/** The finishing blow (death or knockout) plays this long before the summary. */
export const ENDING_MS = 1500;

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Resolve with the promise's value, but no sooner than ms. */
async function atLeast<T>(promise: Promise<T>, ms: number): Promise<T> {
  const [value] = await Promise.all([promise, wait(ms)]);
  return value;
}

function startErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.code === "time_limit_reached") {
    return "Your daily practice time is complete. Come back tomorrow!";
  }
  if (error instanceof ApiError && error.status === 403) {
    return "That world is still locked. Clear more quests to reach it.";
  }
  return "The battle could not start. Check your connection and try again.";
}

function healthPercent(current: number, maximum: number) {
  return Math.max(0, Math.min(100, (current / maximum) * 100));
}

function microphoneErrorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Allow microphone access in your browser to play pitch quests.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "No microphone was found. Plug one in and try again.";
  }
  return "The microphone could not start. Check it and try again.";
}

export default function BattleArena() {
  const { levelNumber } = useParams();
  const navigate = useNavigate();
  // "Next world" starts the battle before coming here; no "welcome back".
  const freshStart =
    (useLocation().state as { freshStart?: boolean } | null)?.freshStart ===
    true;
  const [level, setLevel] = useState<LevelDetail | null>(null);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [otherBattle, setOtherBattle] = useState<Battle | null>(null);
  const [result, setResult] = useState<TurnResult["level_result"]>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capture, setCapture] = useState<CaptureState>({ phase: "idle" });
  const [rhythm, setRhythm] = useState<RhythmState>({ phase: "idle" });
  const [rhythmErrors, setRhythmErrors] = useState<(number | null)[] | null>(
    null
  );
  const [activeCue, setActiveCue] = useState<number | null>(null);
  const [playingNote, setPlayingNote] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [reveal, setReveal] = useState<Feedback | null>(null);
  const [character, setCharacter] = useState<StudentCharacter | null>(null);
  // Phones: smaller fighters so the stage and the round fit on one screen.
  const phone = useMediaQuery(PHONE_QUERY);
  const fit = (height: number) => (phone ? Math.round(height * 0.62) : height);
  // Phones: when a battle starts or comes back, scroll it to the top of the
  // screen (the top bar slides away), so the stage and the round fit.
  const liveBattleId =
    battle && battle.status !== "COMPLETED" ? battle.battle_id : null;
  useEffect(() => {
    if (!phone || liveBattleId === null) return;
    document
      .querySelector(".battle-page .battle-header")
      ?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  }, [phone, liveBattleId]);
  const [hits, setHits] = useState({ enemy: 0, player: 0 });
  const [ending, setEnding] = useState(false);

  const leaving = useRef(false);
  const timers = useRef<number[]>([]);
  const clicks = useRef<OscillatorNode[]>([]);
  const taps = useRef<number[]>([]);
  const patternStart = useRef(0);
  const [tapFlash, setTapFlash] = useState(0);

  const clearSchedule = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    stopClicks(clicks.current);
    clicks.current = [];
    releaseMusic("rhythm");
    releaseMusic("cue");
    releaseSfx("rhythm");
  }, []);

  useEffect(() => {
    leaving.current = false;
    return () => {
      leaving.current = true;
      clearSchedule();
      releaseMusic("listen");
      releaseSfx("listen");
    };
  }, [clearSchedule]);

  // Load the battle sounds early so the first hit is on time.
  useEffect(() => {
    preloadSfx([
      "encounter",
      "slash",
      "impact",
      "miss",
      "enemy-death",
      "debuff",
      "pause",
      "unpause",
      "xp",
      "level-up"
    ]);
  }, []);

  // The student's chosen avatar fights for them (XP unlocks).
  useEffect(() => {
    let active = true;
    apiFetch<{ character: StudentCharacter }>("/api/characters/me")
      .then((response) => {
        if (active) setCharacter(response.character);
      })
      .catch(() => {
        // Keep the starter avatar.
      });
    return () => {
      active = false;
    };
  }, []);

  // Load the quest and any unfinished battle, so a paused (or interrupted)
  // battle comes back with the same round, health and score.
  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<LevelDetail>(`/api/levels/${levelNumber}`),
      apiFetch<{ battle: Battle | null }>("/api/battles/current").catch(() => ({
        battle: null
      }))
    ])
      .then(([levelResponse, current]) => {
        if (!active) return;
        setLevel(levelResponse);
        const saved = current.battle;
        if (saved && saved.level_number === levelResponse.level_number) {
          setBattle(saved);
          setNotice(
            saved.status === "PAUSED" || (freshStart && saved.turns === 0)
              ? null
              : `Welcome back! Your battle continues from round ${saved.turns + 1}.`
          );
        } else {
          setOtherBattle(saved);
        }
      })
      .catch(() => {
        if (active) setError("This quest could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [levelNumber, freshStart]);

  // This round's notes or tempo, drawn from the quest's pool (game/rounds.ts).
  const battleId = battle?.battle_id;
  const round = battle?.turns ?? 0;
  const roundNotes = useMemo(() => {
    if (!level || level.type !== "PITCH" || battleId === undefined) return [];
    return pitchRoundNotes(level.config as PitchConfig, battleId, round);
  }, [battleId, round, level]);
  const rhythmRound = useMemo(() => {
    if (!level || level.type !== "RHYTHM") return null;
    const config = level.config as RhythmConfig;
    const tempo =
      battleId === undefined
        ? config.tempo_bpm
        : rhythmRoundTempo(config, battleId, round);
    const base =
      battleId === undefined
        ? config.beat_pattern
        : rhythmRoundPattern(config, battleId, round);
    return { tempo, pattern: patternAtTempo(config, tempo, base) };
  }, [battleId, round, level]);

  const inRound = capture.phase !== "idle" || rhythm.phase !== "idle";

  async function startBattle() {
    if (!level) return;
    clearSchedule();
    setBusy(true);
    setError(null);
    setFeedback(null);
    setNotice(null);
    setResult(null);
    setRhythmErrors(null);
    setRhythm({ phase: "idle" });
    try {
      const response = await apiFetch<{ battle: Battle }>("/api/battles", {
        method: "POST",
        body: JSON.stringify({ levelNumber: level.level_number })
      });
      setBattle(response.battle);
      setOtherBattle(null);
      playSfx("encounter");
    } catch (requestError) {
      playSfx("denied");
      setError(startErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  // "Next world" starts the next battle right away, then opens it.
  async function startNextWorld() {
    if (!level) return;
    const next = level.level_number + 1;
    setBusy(true);
    setError(null);
    try {
      await apiFetch<{ battle: Battle }>("/api/battles", {
        method: "POST",
        body: JSON.stringify({ levelNumber: next })
      });
      playSfx("encounter");
      navigate(`/battle/${next}`, { state: { freshStart: true } });
    } catch (requestError) {
      playSfx("denied");
      setError(startErrorMessage(requestError));
      setBusy(false);
    }
  }

  async function submitRound(accuracy: number, message: string) {
    if (!battle) return;
    setBusy(true);
    setScoring(true);
    setError(null);
    try {
      const response = await atLeast(
        apiFetch<TurnResult>(`/api/battles/${battle.battle_id}/turns`, {
          method: "POST",
          body: JSON.stringify({
            accuracy: Math.round(accuracy * 100) / 100,
            score: Math.round(accuracy * 10)
          })
        }),
        SCORING_MIN_MS
      );
      if (leaving.current) return;
      setBattle(response.battle);
      setResult(response.level_result);
      // Keep the top bar's level and XP in step with the reward.
      const reward = response.level_result;
      if (reward) {
        setCharacter((current) =>
          current ? { ...current, xp: reward.xp, level: reward.level } : current
        );
      }
      setFeedback({ accuracy, message });
      // A swing at the monster (or a miss), then its counter-attack.
      playSfx(response.turn.player_damage > 0 ? "slash" : "miss");
      if (response.turn.enemy_damage > 0) playSfx("impact", 350);
      // Hit sparks on whoever took damage this round.
      setHits((current) => ({
        enemy: current.enemy + (response.turn.player_damage > 0 ? 1 : 0),
        player: current.player + (response.turn.enemy_damage > 0 ? 1 : 0)
      }));
      if (response.battle.status === "COMPLETED") {
        // Let the finishing blow play before the summary.
        playSfx(
          response.battle.outcome === "WON" ? "enemy-death" : "debuff",
          500
        );
        setEnding(true);
        timers.current.push(
          window.setTimeout(() => setEnding(false), ENDING_MS)
        );
      }
      // Show the score big for a moment, then fade into the next round.
      if (response.battle.status !== "COMPLETED") {
        setReveal({ accuracy, message });
        timers.current.push(
          window.setTimeout(() => setReveal(null), REVEAL_MS)
        );
      }
    } catch {
      setError("That round could not be saved. Please try it again.");
    } finally {
      setScoring(false);
      setBusy(false);
    }
  }

  function hearNote() {
    if (!roundNotes.length || playingNote) return;
    try {
      const duration =
        roundNotes.length === 1
          ? playNote(roundNotes[0], REFERENCE_NOTE_MS)
          : playNotes(roundNotes, SEQUENCE_PREVIEW_NOTE_MS);
      setPlayingNote(true);
      // Lower the music under the reference note, then bring it back.
      duckMusic("cue", 0.25);
      timers.current.push(
        window.setTimeout(() => {
          setPlayingNote(false);
          releaseMusic("cue");
        }, duration)
      );
    } catch {
      setError("Sound could not play on this device.");
    }
  }

  // The music fades out while the microphone listens, so the song is never
  // graded as the student's voice, and comes back afterwards.
  async function checkPitch() {
    duckMusic("listen", 0);
    holdSfx("listen");
    try {
      await listenAndGrade();
    } finally {
      releaseMusic("listen");
      releaseSfx("listen");
    }
  }

  async function listenAndGrade() {
    if (!level || !roundNotes.length || !battle) return;
    const config = level.config as PitchConfig;
    const notes = roundNotes;
    const segmentsMs =
      notes.length === 1
        ? [PITCH_LISTEN_MS]
        : notes.map(() => config.hold_time_ms + SEQUENCE_EXTRA_MS);
    let segment = 0;
    setFeedback(null);
    setNotice(null);
    setError(null);

    let session: MicrophoneSession;
    try {
      session = await openMicrophone();
    } catch (micError) {
      setError(microphoneErrorMessage(micError));
      return;
    }

    setCapture({ phase: "countdown", seconds: PITCH_COUNTDOWN_SECONDS });
    let outcome;
    try {
      outcome = await capturePitch(session, {
        countdownSeconds: PITCH_COUNTDOWN_SECONDS,
        calibrateDelayMs: MUSIC_FADE_MS,
        calibrateMs: ROOM_SAMPLE_MS,
        segmentsMs,
        minVoicedMs: config.hold_time_ms,
        isCancelled: () => leaving.current,
        onCountdown: (seconds) => {
          playClick("beat");
          setCapture({ phase: "countdown", seconds });
        },
        onSegment: (index) => {
          segment = index;
          playClick("accent");
        },
        onListen: (progress, reading, gate) => {
          const heard = reading.frequency !== null && reading.rms >= gate;
          const midi = heard
            ? frequencyToMidi(reading.frequency as number)
            : null;
          setCapture({
            phase: "listening",
            segment,
            progress,
            meter: Math.min(1, Math.sqrt(reading.rms / 0.25)),
            note: midi === null ? null : noteName(midi)
          });
        }
      });
    } catch (captureError) {
      if (!(captureError instanceof CaptureCancelled)) {
        setError("The microphone stopped. Please try again.");
      }
      return;
    } finally {
      void session.close();
      // The microphone is off: effects (the hit, the score) may play again.
      releaseSfx("listen");
      if (!leaving.current) setCapture({ phase: "idle" });
    }

    const { verdicts, noisy } = outcome;
    const noisyHint = noisy
      ? " It's noisy here, so a quieter spot will help."
      : "";
    if (verdicts.every((verdict) => verdict.status !== "heard")) {
      setNotice(
        verdicts.some((verdict) => verdict.status === "too_short")
          ? `Hold ${notes.length === 1 ? "your note" : "each note"} a little longer and try again; this round wasn't used.${noisyHint}`
          : `We didn't hear a clear note. Sing a little louder and try again; this round wasn't used.${noisyHint}`
      );
      return;
    }

    const graded = verdicts.map((verdict, index) => {
      const target = notes[index];
      if (verdict.status !== "heard") {
        return { accuracy: 0, text: `${target} missed`, heard: null };
      }
      const targetMidi = noteToMidi(target) as number;
      const cents = centsOffAnyOctave(verdict.frequency, targetMidi) ?? 600;
      const accuracy = Math.max(
        0,
        100 - (Math.abs(cents) / config.tolerance_cents) * 30
      );
      const direction = cents > 5 ? "sharp" : cents < -5 ? "flat" : "on pitch";
      const otherOctave =
        Math.abs(centsOff(verdict.frequency, targetMidi) ?? 0) > 600;
      const heard = noteName(frequencyToMidi(verdict.frequency) as number);
      return {
        accuracy,
        heard,
        otherOctave,
        text:
          direction === "on pitch"
            ? `${target} on pitch`
            : `${target} ${Math.abs(Math.round(cents))} cents ${direction}`,
        detail: `${Math.abs(Math.round(cents))} cents ${direction}`
      };
    });
    const accuracy =
      graded.reduce((sum, note) => sum + note.accuracy, 0) / graded.length;
    const only = graded[0];
    const message =
      notes.length === 1 && "detail" in only
        ? `Heard ${only.heard} · ${only.detail}${only.otherOctave ? " (another octave counts too)" : ""}`
        : graded.map((note) => note.text).join(" · ");
    await submitRound(accuracy, message);
  }

  // Rhythm rounds run on the audio clock: a four-click count-in, then the
  // metronome under the pattern. "preview" also plays the pattern as cues.
  async function runRhythm(mode: "preview" | "play") {
    if (!level || !rhythmRound) return;
    const config = level.config as RhythmConfig;
    const { pattern, tempo } = rhythmRound;
    clearSchedule();
    setFeedback(null);
    setNotice(null);
    setError(null);
    if (mode === "play") setRhythmErrors(null);
    // A song at another tempo would throw off the count, so it fades out,
    // and effects wait until the round is over.
    duckMusic("rhythm", 0);
    holdSfx("rhythm");

    let context: AudioContext;
    try {
      context = audioContext();
      // Start the audio clock before scheduling, so the count-in and the
      // tap timing line up even on the first round.
      await context.resume();
    } catch {
      setError("Sound could not play on this device.");
      return;
    }
    const beat = beatMs(tempo);
    const firstClick = context.currentTime + 0.2;
    const audioPatternStart = firstClick + (COUNT_IN_BEATS * beat) / 1000;
    for (let index = 0; index < COUNT_IN_BEATS; index += 1) {
      clicks.current.push(
        scheduleClick(
          context,
          firstClick + (index * beat) / 1000,
          index === 0 ? "accent" : "beat"
        )
      );
    }
    for (const time of metronomeBeats(pattern, tempo)) {
      clicks.current.push(
        scheduleClick(context, audioPatternStart + time / 1000, "beat")
      );
    }
    if (mode === "preview") {
      for (const time of pattern) {
        clicks.current.push(
          scheduleClick(context, audioPatternStart + time / 1000, "cue")
        );
      }
    }

    // Compare taps with when the clicks are actually heard.
    const firstClickAt = heardAt(context, firstClick);
    patternStart.current = firstClickAt + COUNT_IN_BEATS * beat;
    taps.current = [];

    const at = (time: number, action: () => void) => {
      timers.current.push(
        window.setTimeout(action, Math.max(0, time - performance.now()))
      );
    };
    const countPhase = mode === "preview" ? "preview" : "countin";
    for (let index = 0; index < COUNT_IN_BEATS; index += 1) {
      at(firstClickAt + index * beat, () =>
        setRhythm({ phase: countPhase, count: index + 1 })
      );
    }
    at(patternStart.current, () =>
      setRhythm({
        phase: mode === "preview" ? "preview" : "playing",
        count: null
      })
    );
    if (mode === "preview") {
      pattern.forEach((time, index) =>
        at(patternStart.current + time, () => setActiveCue(index))
      );
    }
    const last = pattern[pattern.length - 1] ?? 0;
    const end =
      patternStart.current + last + Math.max(beat, config.timing_window_ms * 3);
    at(end, () => {
      releaseMusic("rhythm");
      releaseSfx("rhythm");
      setActiveCue(null);
      setRhythm({ phase: "idle" });
      if (mode === "play") void finishRhythm(pattern, config.timing_window_ms);
    });
    setRhythm({ phase: countPhase, count: null });
  }

  async function finishRhythm(pattern: number[], windowMs: number) {
    if (!taps.current.length) {
      setNotice(
        "No taps were heard. Tap the button or press the space bar on the beat; this round wasn't used."
      );
      return;
    }
    const grade = gradeTaps(pattern, taps.current, windowMs);
    setRhythmErrors(grade.errors);
    const hits = grade.errors.filter((value) => value !== null) as number[];
    const average = hits.length
      ? hits.reduce((sum, value) => sum + value, 0) / hits.length
      : 0;
    const timing =
      Math.abs(average) < 15
        ? "right on time"
        : `${Math.abs(Math.round(average))} ms ${average < 0 ? "early" : "late"} on average`;
    await submitRound(
      grade.accuracy,
      `${hits.length} of ${pattern.length} beats · ${timing}`
    );
  }

  const recordTap = useCallback(() => {
    taps.current.push(performance.now() - patternStart.current);
    setTapFlash((count) => count + 1);
  }, []);

  const tapping = rhythm.phase === "countin" || rhythm.phase === "playing";
  useEffect(() => {
    if (!tapping) return;
    function onKey(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat) return;
      event.preventDefault();
      recordTap();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tapping, recordTap]);

  async function changeStatus(action: "pause" | "resume") {
    if (!battle) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await apiFetch<{ battle: Battle }>(
        `/api/battles/${battle.battle_id}/${action}`,
        { method: "POST" }
      );
      setBattle(response.battle);
      playSfx(action === "pause" ? "pause" : "unpause");
    } catch {
      playSfx("denied");
      setError(`The battle could not ${action}.`);
    } finally {
      setBusy(false);
    }
  }

  if (error && !level) {
    return <BattleState message={error} />;
  }
  if (!level) return <PageLoader message="Loading battle…" />;

  const rhythmConfig =
    level.type === "RHYTHM" ? (level.config as RhythmConfig) : null;
  const monster = monsterFor(level.level_number);
  const avatar = avatarFor(character?.avatar);

  return (
    <div className="battle-page">
      <StudentHeader character={character} />
      <div className="battle-header">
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
      </div>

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
            {otherBattle && (
              <p className="battle-notice" role="status">
                You have an unfinished battle in World{" "}
                {otherBattle.level_number}. Starting this quest will end it.{" "}
                <Link to={`/battle/${otherBattle.level_number}`}>
                  Go back to it
                </Link>
              </p>
            )}
            <button type="button" onClick={startBattle} disabled={busy}>
              <Play size={19} aria-hidden="true" />
              {busy ? "Starting…" : "Start battle"}
            </button>
            {error && <p className="battle-error">{error}</p>}
          </section>
        ) : battle.status === "COMPLETED" && !ending ? (
          <BattleResult
            battle={battle}
            result={result}
            levelNumber={level.level_number}
            monster={monster}
            avatar={avatar}
            onReplay={startBattle}
            onNext={startNextWorld}
            error={error}
            busy={busy}
          />
        ) : (
          <>
            <section className="battle-stage" aria-label="Battle status">
              <div className="battle-side">
                <HealthBar
                  label="You"
                  current={battle.player_health}
                  maximum={battle.player_max_health}
                />
                <div
                  className="battle-fighter is-player"
                  data-down={ending && battle.outcome === "LOST"}
                >
                  <Sprite
                    sheet={avatar.sheet}
                    height={fit(130)}
                    label={avatar.name}
                  />
                  {hits.player > 0 && (
                    <Sprite
                      key={`player-hit-${hits.player}`}
                      sheet={EFFECTS.hit}
                      height={fit(80)}
                      once
                      className="battle-hit"
                    />
                  )}
                </div>
              </div>
              <div className="battle-versus" aria-hidden="true">
                <span>VS</span>
              </div>
              <div className="battle-side">
                <HealthBar
                  label={monster.name}
                  current={battle.enemy_health}
                  maximum={battle.enemy.max_health}
                  enemy
                />
                <div
                  className="battle-fighter is-enemy"
                  data-boss={level.is_boss}
                  key={`enemy-${hits.enemy}`}
                  data-hit={hits.enemy > 0}
                >
                  {ending && battle.outcome === "WON" ? (
                    <Sprite
                      sheet={EFFECTS.death}
                      height={fit(Math.max(150, monster.height))}
                      once
                      label={`${monster.name} defeated`}
                    />
                  ) : (
                    <Sprite
                      sheet={monster.sheet}
                      height={fit(monster.height)}
                      label={monster.name}
                    />
                  )}
                  {hits.enemy > 0 && !ending && (
                    <Sprite
                      sheet={EFFECTS.hit}
                      height={fit(90)}
                      once
                      className="battle-hit"
                    />
                  )}
                </div>
              </div>
            </section>

            <section className="battle-task" aria-live="polite">
              {ending ? (
                <div className="battle-scoring" role="status">
                  <h1>
                    {battle.outcome === "WON"
                      ? `${monster.name} is defeated!`
                      : `The ${monster.name} wins this time…`}
                  </h1>
                </div>
              ) : scoring ? (
                <div className="battle-scoring" role="status">
                  <span className="battle-spinner" aria-hidden="true" />
                  <h1>Scoring…</h1>
                </div>
              ) : reveal ? (
                <button
                  type="button"
                  className="battle-reveal"
                  data-passed={reveal.accuracy >= 70}
                  onClick={() => setReveal(null)}
                >
                  <PixelIcon name={reveal.accuracy >= 70 ? "check" : "cross"} />
                  <span className="battle-reveal-score">
                    {Math.round(reveal.accuracy)}%
                  </span>
                  <span className="battle-reveal-label">
                    {reveal.accuracy >= 90
                      ? "Amazing!"
                      : reveal.accuracy >= 70
                        ? "Nice hit!"
                        : "Keep going!"}
                  </span>
                  <span className="battle-reveal-detail">{reveal.message}</span>
                  <span className="battle-reveal-next">Next round →</span>
                </button>
              ) : battle.status === "PAUSED" ? (
                <>
                  <Pause size={42} aria-hidden="true" />
                  <h1>Battle paused</h1>
                  <span className="battle-help">
                    Round {battle.turns + 1} of {level.round_count} is saved.
                  </span>
                  <button
                    type="button"
                    onClick={() => changeStatus("resume")}
                    disabled={busy}
                  >
                    <Play size={18} aria-hidden="true" /> Resume
                  </button>
                </>
              ) : level.type === "PITCH" ? (
                <PitchTask
                  notes={roundNotes}
                  capture={capture}
                  busy={busy}
                  playingNote={playingNote}
                  onHear={hearNote}
                  onCheck={checkPitch}
                />
              ) : (
                rhythmConfig &&
                rhythmRound && (
                  <RhythmTask
                    config={rhythmConfig}
                    pattern={rhythmRound.pattern}
                    tempo={rhythmRound.tempo}
                    rhythm={rhythm}
                    busy={busy}
                    activeCue={activeCue}
                    errors={rhythmErrors}
                    tapFlash={tapFlash}
                    onPreview={() => void runRhythm("preview")}
                    onPlay={() => void runRhythm("play")}
                    onTap={recordTap}
                  />
                )
              )}

              {notice && (
                <p className="battle-notice" role="status">
                  {notice}
                </p>
              )}
              {feedback && !reveal && !scoring && (
                <p className="battle-feedback">
                  <strong>{Math.round(feedback.accuracy)}% accurate</strong>
                  {feedback.message}
                </p>
              )}
              {error && <p className="battle-error">{error}</p>}
            </section>

            {battle.status === "ACTIVE" && !ending && (
              <button
                type="button"
                className="battle-pause"
                onClick={() => changeStatus("pause")}
                disabled={busy || inRound}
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

function PitchTask({
  notes,
  capture,
  busy,
  playingNote,
  onHear,
  onCheck
}: {
  notes: string[];
  capture: CaptureState;
  busy: boolean;
  playingNote: boolean;
  onHear: () => void;
  onCheck: () => void;
}) {
  const sequence = notes.length > 1;
  const noteRow = (current: number | null) => (
    <ol className="battle-notes" aria-label="Notes to sing">
      {notes.map((note, index) => (
        <li key={`${note}-${index}`} data-current={index === current}>
          {note}
        </li>
      ))}
    </ol>
  );

  if (capture.phase === "countdown") {
    return (
      <>
        <p>Get ready to sing {notes.join(", ")}</p>
        <h1
          className="battle-countdown"
          aria-label={`Starting in ${capture.seconds}`}
        >
          {capture.seconds}
        </h1>
        {capture.seconds > 1 ? (
          <span className="battle-quiet" role="status">
            <VolumeX size={22} aria-hidden="true" />
            Shh! Stay quiet, we're checking the room's noise.
          </span>
        ) : (
          <span className="battle-quiet is-ready" role="status">
            Breathe in… get ready!
          </span>
        )}
      </>
    );
  }
  if (capture.phase === "listening") {
    return (
      <>
        <p>Sing {notes[capture.segment]} now</p>
        {sequence && noteRow(capture.segment)}
        <h1 className="battle-target-note battle-listening">
          {capture.note ?? "…"}
        </h1>
        <span
          className="battle-meter"
          role="meter"
          aria-label="Microphone level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(capture.meter * 100)}
        >
          <span style={{ width: `${capture.meter * 100}%` }} />
        </span>
        <span
          className="battle-listen-progress"
          role="progressbar"
          aria-label="Listening time"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(capture.progress * 100)}
        >
          <span style={{ width: `${capture.progress * 100}%` }} />
        </span>
      </>
    );
  }
  return (
    <>
      <p>{sequence ? "Sing these notes in order" : "Sing or play this note"}</p>
      {sequence ? (
        noteRow(null)
      ) : (
        <h1 className="battle-target-note">{notes[0]}</h1>
      )}
      <div className="battle-actions">
        <button
          type="button"
          className="battle-secondary"
          onClick={onHear}
          disabled={busy || playingNote}
        >
          <Volume2 size={19} aria-hidden="true" />
          {playingNote
            ? "Playing…"
            : sequence
              ? "Hear the notes"
              : "Hear the note"}
        </button>
        <button type="button" onClick={onCheck} disabled={busy || playingNote}>
          <Mic size={19} aria-hidden="true" />
          {sequence ? "Sing the notes" : "Check my note"}
        </button>
      </div>
      <span className="battle-help">
        {sequence
          ? "After a 3-second countdown, sing one note at each click."
          : "After a 3-second countdown, hold the note for about 3 seconds."}
      </span>
    </>
  );
}

function RhythmTask({
  config,
  pattern,
  tempo,
  rhythm,
  busy,
  activeCue,
  errors,
  tapFlash,
  onPreview,
  onPlay,
  onTap
}: {
  config: RhythmConfig;
  pattern: number[];
  tempo: number;
  rhythm: RhythmState;
  busy: boolean;
  activeCue: number | null;
  errors: (number | null)[] | null;
  tapFlash: number;
  onPreview: () => void;
  onPlay: () => void;
  onTap: () => void;
}) {
  const length = pattern[pattern.length - 1] || 1;
  const tapping = rhythm.phase === "countin" || rhythm.phase === "playing";
  return (
    <>
      <p>
        {rhythm.phase === "preview"
          ? "Listen to the rhythm"
          : tapping
            ? "Tap the rhythm"
            : "Find the pulse"}
      </p>
      {rhythm.phase !== "idle" && rhythm.count !== null ? (
        <h1 className="battle-countdown" aria-label={`Count ${rhythm.count}`}>
          {rhythm.count}
        </h1>
      ) : (
        <h1>{tempo} BPM</h1>
      )}
      <ol className="battle-pattern" aria-label="Rhythm pattern">
        {pattern.map((time, index) => {
          const error = errors?.[index];
          const state =
            activeCue === index
              ? "cue"
              : errors === undefined || errors === null
                ? "idle"
                : error === null || error === undefined
                  ? "miss"
                  : Math.abs(error) <= config.timing_window_ms
                    ? "hit"
                    : "close";
          return (
            <li
              key={index}
              data-state={state}
              style={{ left: `${(time / length) * 100}%` }}
            >
              <span className="sr-only">
                Beat {index + 1}
                {state === "hit"
                  ? ", on time"
                  : state === "miss"
                    ? ", missed"
                    : ""}
              </span>
            </li>
          );
        })}
      </ol>
      {tapping ? (
        <>
          <span className="battle-help is-tap-help">
            Tap the pattern on the beat. The space bar works too.
          </span>
          <button
            type="button"
            className="battle-tap"
            data-flash={tapFlash % 2}
            onPointerDown={onTap}
          >
            TAP
          </button>
        </>
      ) : (
        <>
          <div className="battle-actions">
            <button
              type="button"
              className="battle-secondary"
              onClick={onPreview}
              disabled={busy || rhythm.phase !== "idle"}
            >
              <Ear size={19} aria-hidden="true" />
              {rhythm.phase === "preview" ? "Playing…" : "Hear the rhythm"}
            </button>
            <button
              type="button"
              onClick={onPlay}
              disabled={busy || rhythm.phase !== "idle"}
            >
              <Play size={19} aria-hidden="true" /> Start round
            </button>
          </div>
          <span className="battle-help">
            You get four clicks to count in, then tap along with the metronome.
          </span>
        </>
      )}
    </>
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
  levelNumber,
  monster,
  avatar,
  onReplay,
  onNext,
  error,
  busy
}: {
  battle: Battle;
  result: TurnResult["level_result"];
  levelNumber: number;
  monster: Monster;
  avatar: Avatar;
  onReplay: () => void;
  onNext: () => void;
  error: string | null;
  busy: boolean;
}) {
  const won = battle.outcome === "WON";
  const xpGained = result?.xp_gained ?? 0;
  const xpAfter = result?.xp ?? null;
  const xpBefore = xpAfter === null ? null : xpAfter - xpGained;
  const levelBefore = xpBefore === null ? null : levelForXp(xpBefore);
  const levelAfter = result?.level ?? null;
  const leveledUp =
    levelBefore !== null && levelAfter !== null && levelAfter > levelBefore;
  const [showLevelUp, setShowLevelUp] = useState(leveledUp);
  const unlocks =
    leveledUp && levelBefore !== null && levelAfter !== null
      ? unlocksBetween(levelBefore, levelAfter)
      : { avatars: [], titles: [] };
  const finale = won && levelNumber === 6;
  const barFrom = xpBefore === null ? 0 : leveledUp ? 0 : xpBefore % 100;
  // A level-up fills the bar all the way; otherwise it fills to the new XP.
  const barTo = xpAfter === null ? 0 : leveledUp ? 100 : xpAfter % 100;

  // A chime as the XP bar fills, and a fanfare when a level is reached.
  useEffect(() => {
    if (xpGained > 0) playSfx("xp", 300);
    if (leveledUp) playSfx("level-up", 1200);
  }, [xpGained, leveledUp]);

  return (
    <section
      className="battle-result"
      data-won={won}
      data-finale={finale}
      aria-labelledby="battle-result-title"
    >
      <Sprite
        sheet={avatar.sheet}
        height={110}
        label={avatar.name}
        className="battle-result-avatar"
      />
      <p>
        {finale
          ? "All six worlds cleared"
          : won
            ? "Quest cleared"
            : "Keep practicing"}
      </p>
      <h1 id="battle-result-title">
        {finale
          ? "You beat beatBound!"
          : won
            ? `You defeated the ${monster.name}!`
            : `The ${monster.name} got away`}
      </h1>
      {finale && (
        <span className="battle-result-finale">
          <Sparkles size={18} aria-hidden="true" /> The Moonlight Demon is gone
          and every world sings again. Replay any world to beat your best score
          and climb the leaderboard.
        </span>
      )}

      <dl className="battle-result-stats">
        <div>
          <dt>Accuracy</dt>
          <dd>{Math.round(battle.accuracy)}%</dd>
        </div>
        <div>
          <dt>Rounds</dt>
          <dd>
            {battle.turns} / {battle.round_limit}
          </dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>{battle.score}</dd>
        </div>
      </dl>

      {xpAfter !== null && (
        <div className="battle-result-xp">
          <strong>
            {xpGained > 0
              ? `+${xpGained} XP`
              : won
                ? "No new XP: you already cleared this world"
                : "No XP this time: score 70% to win"}
          </strong>
          <span
            className="battle-result-xpbar"
            role="progressbar"
            aria-label="XP toward next level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={barTo}
            style={
              {
                "--xp-from": `${barFrom}%`,
                "--xp-to": `${barTo}%`
              } as CSSProperties
            }
          >
            <span />
          </span>
          <small>
            Level {levelAfter} · {xpAfter} XP
          </small>
        </div>
      )}
      {!won && (
        <span className="battle-result-tip">
          Tip: use “Hear the note” or “Hear the rhythm” before each round.
        </span>
      )}

      {error && (
        <p className="battle-error" role="alert">
          {error}
        </p>
      )}
      <div className="battle-result-actions">
        {won && levelNumber < 6 && (
          <button
            type="button"
            className="battle-result-next"
            onClick={onNext}
            disabled={busy}
          >
            Next world <PixelIcon name="arrow" />
          </button>
        )}
        <button type="button" onClick={onReplay} disabled={busy}>
          <RotateCcw size={17} aria-hidden="true" /> Replay
        </button>
        <Link to={finale ? "/home" : "/quests"}>
          {finale ? "Back to dashboard" : "Quest map"}
        </Link>
      </div>

      {showLevelUp &&
        levelAfter !== null &&
        createPortal(
          <div className="level-up-backdrop">
            <div
              className="level-up"
              role="dialog"
              aria-modal="true"
              aria-labelledby="level-up-title"
            >
              <p>Level up!</p>
              <h2 id="level-up-title">You reached level {levelAfter}</h2>
              {unlocks.avatars.length + unlocks.titles.length > 0 && (
                <>
                  <span>New unlocks:</span>
                  <ul>
                    {unlocks.avatars.map((item) => (
                      <li key={item.id}>
                        <Sprite sheet={item.sheet} height={64} />
                        {item.name}
                      </li>
                    ))}
                    {unlocks.titles.map((item) => (
                      <li key={item.id}>
                        <PixelIcon name="check" />“{item.name}” title
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="level-up-actions">
                <Link to="/home?look=1">Choose my look</Link>
                <button type="button" onClick={() => setShowLevelUp(false)}>
                  Keep playing
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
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
