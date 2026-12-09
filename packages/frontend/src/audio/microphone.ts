import { PitchDetector } from "pitchy";

// Microphone input for pitch quests (US-01, FR-01). Pitchy (McLeod Pitch
// Method) estimates the sung frequency and a clarity score from 0 to 1. Low
// clarity means noise or breath rather than a note, so those readings are
// ignored. A short room-noise sample taken during the countdown sets how loud
// a reading must be to count, so steady background noise is not graded.

/** Pitchy clarity below this is treated as noise, not a sung note. */
export const MIN_CLARITY = 0.9;
/** Lowest and highest frequencies accepted as singing (about C2 to C6). */
export const MIN_FREQUENCY_HZ = 65;
export const MAX_FREQUENCY_HZ = 1100;
/** How often the microphone is read while listening. */
export const FRAME_MS = 50;
/** Rooms louder than this get a "find a quieter spot" hint. */
export const NOISY_ROOM_RMS = 0.05;

const SILENCE_RMS = 0.01;
const NOISE_MARGIN = 2.5;
const FFT_SIZE = 2048;

export interface FrameReading {
  /** Loudness of the frame (root mean square of the samples). */
  rms: number;
  /** Detected pitch in Hz, or null when Pitchy was not confident. */
  frequency: number | null;
  clarity: number;
}

export type PitchVerdict =
  | { status: "heard"; frequency: number; voicedMs: number }
  | { status: "silent" }
  | { status: "too_short"; voicedMs: number };

export function rootMeanSquare(samples: Float32Array): number {
  if (!samples.length) return 0;
  let energy = 0;
  for (const sample of samples) energy += sample * sample;
  return Math.sqrt(energy / samples.length);
}

/** Minimum loudness a reading needs, given the room's noise level. */
export function noiseGate(roomRms: number): number {
  return Math.max(SILENCE_RMS, roomRms * NOISE_MARGIN);
}

type Detector = Pick<PitchDetector<Float32Array>, "findPitch">;

/** Analyze one frame of microphone samples. */
export function readFrame(
  samples: Float32Array,
  sampleRate: number,
  detector: Detector = PitchDetector.forFloat32Array(samples.length)
): FrameReading {
  const rms = rootMeanSquare(samples);
  const [pitch, clarity] = detector.findPitch(samples, sampleRate);
  const confident =
    clarity >= MIN_CLARITY &&
    pitch >= MIN_FREQUENCY_HZ &&
    pitch <= MAX_FREQUENCY_HZ;
  return { rms, frequency: confident ? pitch : null, clarity };
}

function median(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * Turn one listening window into a single pitch. Only clear readings louder
 * than the noise gate count. The student must hold the note for at least
 * minVoicedMs; the first fifth of the note (the attack, while the voice
 * settles) is skipped and the median of the rest is graded.
 */
export function summarizePitch(
  readings: FrameReading[],
  gate: number,
  minVoicedMs: number,
  frameMs = FRAME_MS
): PitchVerdict {
  const voiced = readings
    .filter((reading) => reading.frequency !== null && reading.rms >= gate)
    .map((reading) => reading.frequency as number);
  if (!voiced.length) return { status: "silent" };
  const voicedMs = voiced.length * frameMs;
  if (voicedMs < minVoicedMs) return { status: "too_short", voicedMs };
  const steady =
    voiced.length >= 5 ? voiced.slice(Math.floor(voiced.length / 5)) : voiced;
  return { status: "heard", frequency: median(steady), voicedMs };
}

export interface MicrophoneSession {
  read(): FrameReading;
  close(): Promise<void>;
}

/** Ask for the microphone and start analyzing it. */
export async function openMicrophone(): Promise<MicrophoneSession> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("microphone_unavailable");
  }
  // Browser voice processing is built for speech calls and can flatten a
  // sung note, so it is turned off; the noise gate handles the room instead.
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    }
  });
  const context = new AudioContext();
  await context.resume();
  const analyser = context.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  context.createMediaStreamSource(stream).connect(analyser);
  const frame = new Float32Array(analyser.fftSize);
  const detector = PitchDetector.forFloat32Array(analyser.fftSize);

  return {
    read() {
      analyser.getFloatTimeDomainData(frame);
      return readFrame(frame, context.sampleRate, detector);
    },
    async close() {
      stream.getTracks().forEach((track) => track.stop());
      await context.close();
    }
  };
}

export interface CaptureOptions {
  countdownSeconds: number;
  /** Room noise is sampled for calibrateMs, starting calibrateDelayMs into
   * the countdown (after background music has faded). */
  calibrateDelayMs?: number;
  calibrateMs: number;
  /**
   * One listening window per note: [3000] for a single held note, or one
   * window per note of a sequence, sung back to back.
   */
  segmentsMs: number[];
  /** Each note must be held this long (the quest's hold_time_ms). */
  minVoicedMs: number;
  onCountdown(secondsLeft: number): void;
  /** Called when each note's window starts (cue the singer here). */
  onSegment(index: number): void;
  onListen(progress: number, reading: FrameReading, gate: number): void;
  isCancelled(): boolean;
}

export interface CaptureResult {
  /** One verdict per segment, in order. */
  verdicts: PitchVerdict[];
  noisy: boolean;
}

export class CaptureCancelled extends Error {
  constructor() {
    super("capture_cancelled");
    this.name = "CaptureCancelled";
  }
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Countdown (measuring the room), then listen to each note window in turn
 * and grade every window on its own.
 */
export async function capturePitch(
  session: MicrophoneSession,
  options: CaptureOptions
): Promise<CaptureResult> {
  const roomLevels: number[] = [];
  const countdownMs = options.countdownSeconds * 1000;
  let start = performance.now();
  let lastSecond = -1;

  for (;;) {
    if (options.isCancelled()) throw new CaptureCancelled();
    const elapsed = performance.now() - start;
    if (elapsed >= countdownMs) break;
    const secondsLeft = Math.ceil((countdownMs - elapsed) / 1000);
    if (secondsLeft !== lastSecond) {
      lastSecond = secondsLeft;
      options.onCountdown(secondsLeft);
    }
    const delay = options.calibrateDelayMs ?? 0;
    if (elapsed >= delay && elapsed < delay + options.calibrateMs) {
      roomLevels.push(session.read().rms);
    }
    await wait(FRAME_MS);
  }

  const roomRms = roomLevels.length ? median(roomLevels) : 0;
  const gate = noiseGate(roomRms);
  const totalMs = options.segmentsMs.reduce((sum, ms) => sum + ms, 0);
  const segments: FrameReading[][] = options.segmentsMs.map(() => []);
  let segment = -1;
  start = performance.now();

  for (;;) {
    if (options.isCancelled()) throw new CaptureCancelled();
    const elapsed = performance.now() - start;
    if (elapsed >= totalMs) break;
    let index = 0;
    let boundary = options.segmentsMs[0];
    while (elapsed >= boundary && index < segments.length - 1) {
      index += 1;
      boundary += options.segmentsMs[index];
    }
    if (index !== segment) {
      segment = index;
      options.onSegment(index);
    }
    const reading = session.read();
    segments[index].push(reading);
    options.onListen(elapsed / totalMs, reading, gate);
    await wait(FRAME_MS);
  }

  return {
    verdicts: segments.map((readings) =>
      summarizePitch(readings, gate, options.minVoicedMs)
    ),
    noisy: roomRms >= NOISY_ROOM_RMS
  };
}
