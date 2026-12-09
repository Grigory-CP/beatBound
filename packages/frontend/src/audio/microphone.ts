/** Estimate the fundamental frequency of a mono audio frame. */
export function detectFundamentalFrequency(
  samples: Float32Array,
  sampleRate: number
): number | null {
  let energy = 0;
  for (const sample of samples) energy += sample * sample;
  if (Math.sqrt(energy / samples.length) < 0.015) return null;

  const minOffset = Math.floor(sampleRate / 1000);
  const maxOffset = Math.min(
    Math.floor(sampleRate / 70),
    Math.floor(samples.length / 2)
  );
  let bestOffset = -1;
  let bestCorrelation = -Infinity;

  for (let offset = minOffset; offset <= maxOffset; offset += 1) {
    let correlation = 0;
    for (let index = 0; index < samples.length - offset; index += 1) {
      correlation += samples[index] * samples[index + offset];
    }
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestOffset = offset;
    }
  }

  return bestOffset > 0 ? sampleRate / bestOffset : null;
}

/** Listen briefly and return the median detected pitch. */
export async function listenForPitch(
  durationMs = 1000
): Promise<number | null> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("microphone_unavailable");
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  context.createMediaStreamSource(stream).connect(analyser);
  const frame = new Float32Array(analyser.fftSize);
  const readings: number[] = [];

  try {
    await new Promise<void>((resolve) => {
      const interval = window.setInterval(() => {
        analyser.getFloatTimeDomainData(frame);
        const frequency = detectFundamentalFrequency(frame, context.sampleRate);
        if (frequency) readings.push(frequency);
      }, 60);
      window.setTimeout(() => {
        window.clearInterval(interval);
        resolve();
      }, durationMs);
    });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    await context.close();
  }

  if (!readings.length) return null;
  readings.sort((left, right) => left - right);
  return readings[Math.floor(readings.length / 2)];
}
