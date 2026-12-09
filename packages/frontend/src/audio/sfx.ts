import { useSyncExternalStore } from "react";
import { audioContext } from "./tones";

// Short sound effects for game moments (hits, misses, a monster falling,
// level-ups, pause and resume, saving a look). The sounds come from
// "RPG Essentials SFX - Free" by Leohpaz (see docs/art-credits.md) and live
// in public/sfx/<name>.mp3; replace a file with another MP3 of the same name
// to change a sound. Effects have their own on/off switch and volume in the
// music panel, separate from the music. While the microphone listens or a
// rhythm round runs, effects are held so they are never graded as the
// student's voice or taps.

export type SfxName =
  | "encounter"
  | "slash"
  | "impact"
  | "miss"
  | "enemy-death"
  | "flee"
  | "confirm"
  | "decline"
  | "denied"
  | "pause"
  | "unpause"
  | "equip"
  | "level-up"
  | "xp"
  | "debuff";

/** Per-sound loudness, so no effect jumps out over the others. */
const LOUDNESS: Partial<Record<SfxName, number>> = {
  encounter: 0.55,
  "enemy-death": 0.8,
  "level-up": 0.7,
  debuff: 0.6,
  xp: 0.6,
  confirm: 0.6,
  decline: 0.6
};

const DEFAULT_VOLUME = 0.6;
const STORAGE_KEY = "bb_sfx_settings";

export interface SfxState {
  enabled: boolean;
  /** 0 to 1, from the effects slider. */
  volume: number;
}

const supported =
  typeof window !== "undefined" &&
  typeof window.AudioContext !== "undefined" &&
  typeof window.fetch === "function";

const buffers = new Map<SfxName, Promise<AudioBuffer | null>>();
const holds = new Set<string>();
const listeners = new Set<() => void>();
let output: GainNode | null = null;
let state: SfxState = readSettings();

function readSettings(): SfxState {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      enabled: saved.enabled !== false,
      volume:
        typeof saved.volume === "number" &&
        saved.volume >= 0 &&
        saved.volume <= 1
          ? saved.volume
          : DEFAULT_VOLUME
    };
  } catch {
    return { enabled: true, volume: DEFAULT_VOLUME };
  }
}

function update(next: Partial<SfxState>) {
  state = { ...state, ...next };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode); settings last this visit.
  }
  if (output) output.gain.value = state.volume;
  listeners.forEach((listener) => listener());
}

function load(name: SfxName): Promise<AudioBuffer | null> {
  let found = buffers.get(name);
  if (!found) {
    found = window
      .fetch(`${import.meta.env.BASE_URL}sfx/${name}.mp3`)
      .then((response) => {
        if (!response.ok) throw new Error(`Missing sound ${name}`);
        return response.arrayBuffer();
      })
      .then((data) => audioContext().decodeAudioData(data))
      .catch(() => null);
    buffers.set(name, found);
  }
  return found;
}

/** Fetch and decode sounds ahead of time so the first play is on time. */
export function preloadSfx(names: SfxName[]) {
  if (!supported) return;
  names.forEach((name) => void load(name));
}

/** Play one effect (does nothing when effects are off or held). */
export function playSfx(name: SfxName, delayMs = 0) {
  if (!supported || !state.enabled || state.volume === 0 || holds.size) {
    return;
  }
  void load(name).then((buffer) => {
    if (!buffer || holds.size || !state.enabled) return;
    const context = audioContext();
    if (!output) {
      output = context.createGain();
      output.gain.value = state.volume;
      output.connect(context.destination);
    }
    const gain = context.createGain();
    gain.gain.value = LOUDNESS[name] ?? 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain).connect(output);
    source.start(context.currentTime + delayMs / 1000);
  });
}

/** Keep effects quiet for a reason (e.g. the microphone is listening). */
export function holdSfx(reason: string) {
  holds.add(reason);
}

export function releaseSfx(reason: string) {
  holds.delete(reason);
}

export function setSfxEnabled(value: boolean) {
  update({ enabled: value });
}

export function setSfxVolume(value: number) {
  update({ volume: Math.max(0, Math.min(1, value)) });
}

export function getSfxState() {
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSfxState() {
  return useSyncExternalStore(subscribe, getSfxState, getSfxState);
}
