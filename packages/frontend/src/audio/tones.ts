import { midiToFrequency, noteToMidi } from "./pitch";

// Sound output for battles (SRD 5.4): reference notes for pitch quests and
// metronome clicks for rhythm quests, made with the Web Audio API alone.

let sharedContext: AudioContext | null = null;

/** One shared output context, resumed so it can play after a click. */
export function audioContext(): AudioContext {
  if (!sharedContext || sharedContext.state === "closed") {
    sharedContext = new AudioContext();
  }
  if (sharedContext.state === "suspended") void sharedContext.resume();
  return sharedContext;
}

/** Play a reference note such as "C4". Returns how long it lasts, in ms. */
export function playNote(note: string, durationMs = 1500): number {
  return playNotes([note], durationMs, 0);
}

/**
 * Play notes one after another (a sequence for the student to sing back).
 * Returns the total time in ms.
 */
export function playNotes(notes: string[], noteMs = 700, gapMs = 120): number {
  const context = audioContext();
  let time = context.currentTime + 0.03;
  for (const note of notes) {
    scheduleNote(context, note, time, noteMs);
    time += (noteMs + gapMs) / 1000;
  }
  return notes.length * (noteMs + gapMs) - gapMs + 30;
}

function scheduleNote(
  context: AudioContext,
  note: string,
  start: number,
  durationMs: number
) {
  const midi = noteToMidi(note);
  if (midi === null) return;
  const end = start + durationMs / 1000;

  const oscillator = context.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.value = midiToFrequency(midi);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.4, start + 0.04);
  gain.gain.setValueAtTime(0.4, Math.max(start + 0.05, end - 0.3));
  gain.gain.exponentialRampToValueAtTime(0.001, end);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(end + 0.05);
}

export type ClickKind = "accent" | "beat" | "cue";

const CLICK_HZ: Record<ClickKind, number> = {
  accent: 1600,
  beat: 1000,
  cue: 660
};

/**
 * Schedule a short click at an AudioContext time: "accent" starts a count-in,
 * "beat" is the metronome, "cue" marks the rhythm pattern in a preview.
 */
export function scheduleClick(
  context: AudioContext,
  time: number,
  kind: ClickKind
): OscillatorNode {
  const oscillator = context.createOscillator();
  oscillator.type = kind === "cue" ? "triangle" : "square";
  oscillator.frequency.value = CLICK_HZ[kind];
  const gain = context.createGain();
  const peak = kind === "cue" ? 0.5 : 0.18;
  const length = kind === "cue" ? 0.12 : 0.05;
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(time);
  oscillator.stop(time + length + 0.02);
  return oscillator;
}

/**
 * The performance.now() time at which a sound scheduled for an AudioContext
 * time reaches the speakers (output latency included), so taps measured with
 * performance.now() can be compared with clicks scheduled on the audio clock.
 */
export function heardAt(context: AudioContext, audioTime: number): number {
  const latencyMs =
    ((context.outputLatency || 0) + (context.baseLatency || 0)) * 1000;
  return (
    performance.now() + (audioTime - context.currentTime) * 1000 + latencyMs
  );
}

/** Play one click now (countdown ticks and "sing now" cues). */
export function playClick(kind: ClickKind = "beat") {
  const context = audioContext();
  scheduleClick(context, context.currentTime + 0.01, kind);
}

/** Stop scheduled clicks early (pause, leaving the page). */
export function stopClicks(oscillators: OscillatorNode[]) {
  for (const oscillator of oscillators) {
    try {
      oscillator.stop();
    } catch {
      // Already finished.
    }
  }
}
