import { useEffect, useSyncExternalStore } from "react";
import { audioContext } from "./tones";

// Background music. Each screen type ("scene") has a few songs to choose
// from; each song is one looping MP3 in public/music/ named <scene>-<n>.mp3.
// Replace a file with another MP3 of the same name to change a song. Songs
// crossfade when the screen or the chosen song changes, and gameplay can
// "duck" the music: lower it under a reference note, or fade it out while
// the microphone listens or a rhythm round runs (a song at another tempo
// would throw off tapping). Browsers only allow audio after a tap, click or
// key press, so the music starts then. iPhones (Safari, and Chrome, which
// uses Safari's engine there) only accept a finished tap (touchend/click),
// may refuse a new song until the next tap, and suspend audio when the app
// goes to the background, so every tap checks that the music is really
// playing and starts it again if not. Mute, volume and song choices are
// remembered on this device.

export type Track = "lobby" | "student" | "battle" | "calm";

export interface Song {
  id: string;
  title: string;
}

export const MUSIC_LIBRARY: Record<Track, Song[]> = {
  lobby: [
    { id: "lobby-1", title: "Morning Melody" },
    { id: "lobby-2", title: "Sunny Steps" },
    { id: "lobby-3", title: "Pixel Parade" }
  ],
  student: [
    { id: "student-1", title: "Quest Bounce" },
    { id: "student-2", title: "Level Up" },
    { id: "student-3", title: "Hometown Groove" }
  ],
  battle: [
    { id: "battle-1", title: "Boss Rush" },
    { id: "battle-2", title: "Monster March" },
    { id: "battle-3", title: "Final Stand" }
  ],
  calm: [
    { id: "calm-1", title: "Quiet Study" },
    { id: "calm-2", title: "Soft Focus" },
    { id: "calm-3", title: "Evening Notes" }
  ]
};

export const SCENE_LABEL: Record<Track, string> = {
  lobby: "Lobby music",
  student: "Dashboard music",
  battle: "Battle music",
  calm: "Background music"
};

/** Loudest music gain (slider at 100%); the default slider is 50%. */
const MAX_GAIN = 0.7;
const DEFAULT_VOLUME = 0.5;
const FADE_SECONDS = 1.2;
const DUCK_TIME_CONSTANT = 0.15;
const STORAGE_KEY = "bb_music_settings";

interface Channel {
  element: HTMLAudioElement;
  gain: GainNode;
}

export interface MusicState {
  muted: boolean;
  /** 0 to 1, from the volume slider. */
  volume: number;
  choices: Record<Track, string>;
  scene: Track | null;
}

const supported =
  typeof window !== "undefined" &&
  typeof window.AudioContext !== "undefined" &&
  typeof window.Audio !== "undefined";

let master: GainNode | null = null;
const channels = new Map<string, Channel>();
let playingSong: string | null = null;
let unlocked = false;
const ducks = new Map<string, number>();
const listeners = new Set<() => void>();
let state: MusicState = readSettings();

function defaultChoices(): Record<Track, string> {
  return {
    lobby: "lobby-1",
    student: "student-1",
    battle: "battle-1",
    calm: "calm-1"
  };
}

function readSettings(): MusicState {
  const fallback: MusicState = {
    muted: false,
    volume: DEFAULT_VOLUME,
    choices: defaultChoices(),
    scene: null
  };
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    const choices = { ...fallback.choices };
    for (const scene of Object.keys(MUSIC_LIBRARY) as Track[]) {
      const id = saved.choices?.[scene];
      if (MUSIC_LIBRARY[scene].some((song) => song.id === id)) {
        choices[scene] = id;
      }
    }
    return {
      muted: saved.muted === true,
      volume:
        typeof saved.volume === "number" &&
        saved.volume >= 0 &&
        saved.volume <= 1
          ? saved.volume
          : DEFAULT_VOLUME,
      choices,
      scene: null
    };
  } catch {
    return fallback;
  }
}

function update(next: Partial<MusicState>) {
  state = { ...state, ...next };
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        muted: state.muted,
        volume: state.volume,
        choices: state.choices
      })
    );
  } catch {
    // Storage can be unavailable (private mode); settings last this visit.
  }
  listeners.forEach((listener) => listener());
}

function targetVolume() {
  if (state.muted) return 0;
  let level = 1;
  for (const value of ducks.values()) level = Math.min(level, value);
  return MAX_GAIN * state.volume * level;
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

function channel(songId: string): Channel | null {
  const node = output();
  if (!node) return null;
  let found = channels.get(songId);
  if (!found) {
    const element = new Audio(`${import.meta.env.BASE_URL}music/${songId}.mp3`);
    element.loop = true;
    element.preload = "auto";
    const gain = node.context.createGain();
    gain.gain.value = 0;
    (node.context as AudioContext)
      .createMediaElementSource(element)
      .connect(gain)
      .connect(node);
    found = { element, gain };
    channels.set(songId, found);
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

/** Crossfade to the chosen song of the current scene. */
function startCurrent() {
  if (!unlocked || !state.scene) return;
  const songId = state.choices[state.scene];
  const playing = channel(songId);
  if (!playing) return;
  playingSong = songId;
  void playing.element.play().catch(() => {
    // Still blocked or the file is missing: stay silent.
  });
  fade(playing, 1);
  for (const [id, other] of channels) {
    if (id === songId) continue;
    fade(other, 0);
    window.setTimeout(
      () => {
        if (playingSong !== id) other.element.pause();
      },
      FADE_SECONDS * 1000 + 100
    );
  }
}

/** iOS: a silent sound played during a tap is what unlocks Web Audio. */
function playSilence(context: AudioContext) {
  try {
    const source = context.createBufferSource();
    source.buffer = context.createBuffer(1, 1, 22050);
    source.connect(context.destination);
    source.start(0);
  } catch {
    // Not needed where audio is already allowed.
  }
}

/**
 * Runs on every tap, click and key press (cheap once the music plays):
 * wakes the audio context and (re)starts the current song if it is paused
 * because the browser refused it earlier or the app was in the background.
 */
export function onUserGesture() {
  if (!supported) return;
  const context = audioContext();
  if (context.state !== "running") {
    playSilence(context);
    void context.resume().catch(() => {
      // Still not allowed; the next tap tries again.
    });
  }
  unlocked = true;
  const current = playingSong ? channels.get(playingSong) : undefined;
  if (!current) {
    startCurrent();
  } else if (current.element.paused) {
    void current.element.play().catch(() => {
      // Refused again; the next tap tries again.
    });
  }
}

const GESTURES = ["pointerdown", "touchend", "click", "keydown"] as const;

if (supported) {
  for (const type of GESTURES) {
    window.addEventListener(type, onUserGesture, {
      capture: true,
      passive: true
    });
  }
}

/** Switch to a scene's music (crossfade). */
export function playTrack(track: Track) {
  if (track === state.scene) return;
  update({ scene: track });
  if (supported) startCurrent();
}

/** Choose the song for a scene; plays it now if that scene is on. */
export function chooseSong(track: Track, songId: string) {
  if (!MUSIC_LIBRARY[track].some((song) => song.id === songId)) return;
  update({ choices: { ...state.choices, [track]: songId } });
  if (supported && state.scene === track) startCurrent();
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
  return state.muted;
}

export function setMusicMuted(value: boolean) {
  update({ muted: value });
  applyVolume();
}

export function setMusicVolume(value: number) {
  update({ volume: Math.max(0, Math.min(1, value)) });
  applyVolume();
}

export function getMusicState() {
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMusicState() {
  return useSyncExternalStore(subscribe, getMusicState, getMusicState);
}

export function useMusicMuted() {
  return useMusicState().muted;
}

/** Play a track while this screen is shown (null leaves the music as is). */
export function useMusic(track: Track | null) {
  useEffect(() => {
    if (track) playTrack(track);
  }, [track]);
}
