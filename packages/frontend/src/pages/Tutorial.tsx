import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Drum,
  Mic,
  MicOff,
  Pause,
  Swords,
  Trophy,
  Volume2
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import Mascot from "../components/Mascot";
import ParentCode from "../components/ParentCode";
import StepProgress from "../components/StepProgress";
import { openMicrophone, type MicrophoneSession } from "../audio/microphone";
import { playNote } from "../audio/tones";
import "../components/AuthLayout.css";
import "./Tutorial.css";

// First-run tutorial, shown once right after a student signs up (never on a
// later login): what beatBound is, a sound and microphone check (so the
// browser asks for the microphone here, not in the middle of a battle), and
// how battles work, then the parent code to share with a parent.

type MicState = "idle" | "asking" | "listening" | "heard" | "blocked";

const STEPS = 4;
/** Microphone level that counts as "we can hear you". */
const HEARD_RMS = 0.03;

export default function Tutorial() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  return (
    <div className="auth-page theme-student tutorial-page">
      <Link className="tutorial-skip" to="/home">
        Skip tutorial
      </Link>
      <main className="auth-card tutorial-card">
        <StepProgress step={step} total={STEPS} />
        {step === 0 && <WelcomeStep />}
        {step === 1 && <SoundCheckStep />}
        {step === 2 && <BattleStep />}
        {step === 3 && <ParentStep />}

        <div className="tutorial-actions">
          {step > 0 && (
            <button
              type="button"
              className="tutorial-secondary"
              onClick={() => setStep(step - 1)}
            >
              Back
            </button>
          )}
          {step < STEPS - 1 ? (
            <button
              type="button"
              className="tutorial-primary"
              onClick={() => setStep(step + 1)}
            >
              {step === 0 ? "Let's go" : step === 1 ? "Continue" : "Next"}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="tutorial-secondary"
                onClick={() => navigate("/home")}
              >
                Go to my dashboard
              </button>
              <button
                type="button"
                className="tutorial-primary"
                onClick={() => navigate("/battle/1")}
              >
                <Swords size={19} aria-hidden="true" /> Jump into battle
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function WelcomeStep() {
  return (
    <section className="tutorial-step">
      <Mascot />
      <h1 className="auth-heading">Welcome to beatBound!</h1>
      <p className="auth-subheading">
        Battle music monsters with your voice and your sense of rhythm.
      </p>
      <ul className="tutorial-points">
        <li>
          <Swords size={22} aria-hidden="true" />
          Six worlds to clear, one after another, with two boss battles.
        </li>
        <li>
          <CheckCircle2 size={22} aria-hidden="true" />
          Score 70% or better across a battle to win it.
        </li>
        <li>
          <Trophy size={22} aria-hidden="true" />
          Wins earn XP, level you up and move you up your class leaderboard.
        </li>
      </ul>
    </section>
  );
}

function SoundCheckStep() {
  const [mic, setMic] = useState<MicState>("idle");
  const [level, setLevel] = useState(0);
  const [playing, setPlaying] = useState(false);
  const session = useRef<MicrophoneSession | null>(null);
  const timer = useRef<number | null>(null);
  const noteTimer = useRef<number | null>(null);

  function stopListening() {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    void session.current?.close();
    session.current = null;
  }

  useEffect(
    () => () => {
      stopListening();
      if (noteTimer.current !== null) window.clearTimeout(noteTimer.current);
    },
    []
  );

  function playTestNote() {
    const duration = playNote("C4", 1200);
    setPlaying(true);
    noteTimer.current = window.setTimeout(() => setPlaying(false), duration);
  }

  async function checkMicrophone() {
    setMic("asking");
    try {
      session.current = await openMicrophone();
    } catch {
      setMic("blocked");
      return;
    }
    setMic("listening");
    timer.current = window.setInterval(() => {
      const reading = session.current?.read();
      if (!reading) return;
      setLevel(Math.min(1, Math.sqrt(reading.rms / 0.25)));
      if (reading.rms >= HEARD_RMS) {
        setMic("heard");
        stopListening();
      }
    }, 60);
  }

  return (
    <section className="tutorial-step">
      <h1 className="auth-heading">Sound check</h1>
      <p className="auth-subheading">
        beatBound plays notes and beats and listens to you sing, so it needs
        your speakers and your microphone.
      </p>

      <div className="tutorial-check">
        <Volume2 size={26} aria-hidden="true" />
        <div>
          <strong>1. Turn your volume up</strong>
          <span>You should hear a short note.</span>
        </div>
        <button
          type="button"
          className="tutorial-secondary"
          onClick={playTestNote}
          disabled={playing}
        >
          {playing ? "Playing…" : "Play a test note"}
        </button>
      </div>

      <div className="tutorial-check" data-state={mic}>
        {mic === "blocked" ? (
          <MicOff size={26} aria-hidden="true" />
        ) : (
          <Mic size={26} aria-hidden="true" />
        )}
        <div>
          <strong>2. Allow your microphone</strong>
          {mic === "idle" && (
            <span>Press the button, then choose “Allow” in your browser.</span>
          )}
          {mic === "asking" && <span>Choose “Allow” in your browser.</span>}
          {mic === "listening" && (
            <>
              <span>Now say “hi” or hum a note.</span>
              <span
                className="tutorial-meter"
                role="meter"
                aria-label="Microphone level"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(level * 100)}
              >
                <span style={{ width: `${level * 100}%` }} />
              </span>
            </>
          )}
          {mic === "heard" && (
            <span className="tutorial-ok" role="status">
              We can hear you. You're ready!
            </span>
          )}
          {mic === "blocked" && (
            <span role="alert">
              The microphone is blocked. Click the icon next to the web address,
              allow the microphone, then try again.
            </span>
          )}
        </div>
        {mic !== "heard" && mic !== "listening" && (
          <button
            type="button"
            className="tutorial-secondary"
            onClick={checkMicrophone}
            disabled={mic === "asking"}
          >
            {mic === "blocked" ? "Try again" : "Allow microphone"}
          </button>
        )}
      </div>
      <p className="tutorial-fine">
        Your voice is checked on this device and never uploaded. Only your
        scores are saved.
      </p>
    </section>
  );
}

function BattleStep() {
  return (
    <section className="tutorial-step">
      <h1 className="auth-heading">How battles work</h1>
      <p className="auth-subheading">
        Every battle has 6 rounds (bosses have 10). Each round is a pitch or a
        rhythm challenge.
      </p>
      <div className="tutorial-cards">
        <article>
          <Mic size={26} aria-hidden="true" />
          <h2>Pitch rounds</h2>
          <ol>
            <li>Press “Hear the note” as often as you like.</li>
            <li>Press “Check my note” and wait for 3, 2, 1.</li>
            <li>Sing and hold the note for about 3 seconds.</li>
          </ol>
          <span>High or low voice? Any octave of the note counts.</span>
        </article>
        <article>
          <Drum size={26} aria-hidden="true" />
          <h2>Rhythm rounds</h2>
          <ol>
            <li>Press “Hear the rhythm” to learn the pattern.</li>
            <li>Press “Start round”: four clicks count you in.</li>
            <li>Tap the pattern on the button or the space bar.</li>
          </ol>
          <span>The tempo changes from round to round.</span>
        </article>
      </div>
      <p className="tutorial-fine">
        <Pause size={15} aria-hidden="true" /> Need a break? “Pause and save”
        keeps your round and health for later.
      </p>
    </section>
  );
}

function ParentStep() {
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ classroom: { parent_link_code: string } }>(
      "/api/classrooms/mine"
    )
      .then((response) => {
        if (active) setCode(response.classroom.parent_link_code);
      })
      .catch(() => {
        // The dashboard shows the code too.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="tutorial-step">
      <h1 className="auth-heading">Bring a parent along</h1>
      <p className="auth-subheading">
        A parent or guardian can see your progress and set healthy practice
        time.
      </p>
      <div className="tutorial-check">
        <ParentCode code={code} loading={loading} />
      </div>
      <p className="tutorial-fine">
        You can find this code any time on your dashboard under “Link a parent”,
        or in your profile menu.
      </p>
    </section>
  );
}
