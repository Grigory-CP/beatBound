import { useEffect, useSyncExternalStore } from "react";
import { audioContext } from "./tones";

// Background music. Each track is one looping MP3 in public/music/; replace a
// file with another MP3 of the same name to change the song. Tracks
// crossfade when the screen changes, and gameplay can "duck" the music:
// lower it under a reference note, or fade it out while the microphone
// listens or a rhythm round runs (a song at another tempo would throw off
// tapping). Browsers only allow audio after the first click or key press, so
// the music starts then. Muting is remembered on this device.

export type Track = "lobby" | "student" | "battle" | "calm";

const VOLUME = 0.35;
const FADE_SECONDS = 1.2;
const DUCK_TIME_CONSTANT = 0.15;
const MUTE_KEY = "bb_music_muted";

interface Channel {
  element: HTMLAudioElement;
  gain: GainNode;
}

const supported =
  typeof window !== "undefined" &&
  typeof window.AudioContext !== "undefined" &&
  typeof window.Audio !== "undefined";

let master: GainNode | null = null;
const channels = new Map<Track, Channel>();
let current: Track | null = null;
let unlocked = false;
const ducks = new Map<string, number>();
const listeners = new Set<() => void>();
let muted = readMuted();

function readMuted() {
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

function targetVolume() {
  if (muted) return 0;
  let level = 1;
  for (const value of ducks.values()) level = Math.min(level, value);
  return VOLUME * level;
}

function output(): GainNode | null {
  if (!supported) return null;
  if (!master) {
    const context = audioContext();
    master = context.createGain();
    master.gain.value = targetVolume();
    master.connect(context.destination);
  }
  return master;
}

function applyVolume() {
  const node = output();
  if (!node) return;
  const context = node.context;
  node.gain.cancelScheduledValues(context.currentTime);
  node.gain.setTargetAtTime(
    targetVolume(),
    context.currentTime,
    DUCK_TIME_CONSTANT
  );
}

function channel(track: Track): Channel | null {
  const node = output();
  if (!node) return null;
  let found = channels.get(track);
  if (!found) {
    const element = new Audio(`${import.meta.env.BASE_URL}music/${track}.mp3`);
    element.loop = true;
    element.preload = "auto";
    const gain = node.context.createGain();
    gain.gain.value = 0;
    (node.context as AudioContext)
      .createMediaElementSource(element)
      .connect(gain)
      .connect(node);
    found = { element, gain };
    channels.set(track, found);
  }
  return found;
}

function fade(target: Channel, to: number) {
  const context = target.gain.context;
  const now = context.currentTime;
  target.gain.gain.cancelScheduledValues(now);
  target.gain.gain.setValueAtTime(target.gain.gain.value, now);
  target.gain.gain.linearRampToValueAtTime(to, now + FADE_SECONDS);
}

function startCurrent() {
  if (!unlocked || !current) return;
  const playing = channel(current);
  if (!playing) return;
  void playing.element.play().catch(() => {
    // Still blocked or the file is missing: stay silent.
  });
  fade(playing, 1);
  for (const [track, other] of channels) {
    if (track === current) continue;
    fade(other, 0);
    window.setTimeout(
      () => {
        if (current !== track) other.element.pause();
      },
      FADE_SECONDS * 1000 + 100
    );
  }
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  window.removeEventListener("pointerdown", unlock);
  window.removeEventListener("keydown", unlock);
  void audioContext().resume();
  startCurrent();
}

if (supported) {
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

/** Switch to a track (crossfade). */
export function playTrack(track: Track) {
  if (!supported || track === current) return;
  current = track;
  startCurrent();
}

/** Lower the music for a reason; the lowest active level wins. */
export function duckMusic(reason: string, level: number) {
  ducks.set(reason, level);
  applyVolume();
}

export function releaseMusic(reason: string) {
  if (ducks.delete(reason)) applyVolume();
}

export function isMusicMuted() {
  return muted;
}

export function setMusicMuted(value: boolean) {
  muted = value;
  try {
    window.localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    // Storage can be unavailable (private mode); the choice lasts this visit.
  }
  applyVolume();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMusicMuted() {
  return useSyncExternalStore(subscribe, isMusicMuted, isMusicMuted);
}

/** Play a track while this screen is shown (null leaves the music as is). */
export function useMusic(track: Track | null) {
  useEffect(() => {
    if (track) playTrack(track);
  }, [track]);
}
