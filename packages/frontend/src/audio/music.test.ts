import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Fakes for the browser audio objects, enough for music.ts: an AudioContext
// that starts suspended (as on an iPhone before a tap) and audio elements
// whose play() can be refused, as iOS does outside a finished tap.

class FakeParam {
  value = 0;
  cancelScheduledValues() {}
  setValueAtTime(value: number) {
    this.value = value;
  }
  setTargetAtTime(value: number) {
    this.value = value;
  }
  linearRampToValueAtTime(value: number) {
    this.value = value;
  }
}

class FakeNode {
  gain = new FakeParam();
  context: FakeContext;
  constructor(context: FakeContext) {
    this.context = context;
  }
  connect(node: unknown) {
    return node;
  }
}

class FakeContext {
  static instances: FakeContext[] = [];
  state: "suspended" | "running" = "suspended";
  currentTime = 0;
  destination = {};
  silentSounds = 0;
  constructor() {
    FakeContext.instances.push(this);
  }
  // Like a browser, resume() finishes after the current task.
  resume = vi.fn(async () => {
    await settle();
    if (allowAudio) this.state = "running";
  });
  createGain() {
    return new FakeNode(this);
  }
  createMediaElementSource() {
    return new FakeNode(this);
  }
  createBuffer() {
    return {};
  }
  createBufferSource() {
    return {
      buffer: null,
      connect: () => {},
      start: () => {
        this.silentSounds += 1;
      }
    };
  }
}

class FakeAudio {
  static instances: FakeAudio[] = [];
  src: string;
  loop = false;
  preload = "";
  paused = true;
  constructor(src: string) {
    this.src = src;
    FakeAudio.instances.push(this);
  }
  play = vi.fn(async () => {
    if (!allowAudio) throw new Error("NotAllowedError");
    this.paused = false;
  });
  pause() {
    this.paused = true;
  }
}

let allowAudio = false;
let added: [string, EventListenerOrEventListenerObject, unknown][] = [];

// A fresh copy of music.ts for each test; its tap listeners are removed
// again afterwards so earlier copies don't react to later taps.
async function loadMusic() {
  vi.resetModules();
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("Audio", FakeAudio);
  const original = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation(
    (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: unknown
    ) => {
      added.push([type, listener, options]);
      original(type, listener, options as AddEventListenerOptions);
    }
  );
  return import("./music");
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("background music on phones", () => {
  beforeEach(() => {
    allowAudio = false;
    FakeContext.instances = [];
    FakeAudio.instances = [];
    window.localStorage.clear();
  });
  afterEach(() => {
    for (const [type, listener, options] of added) {
      window.removeEventListener(
        type,
        listener,
        options as EventListenerOptions
      );
    }
    added = [];
  });

  it("waits for a tap, then wakes audio and starts the scene's song", async () => {
    const music = await loadMusic();
    music.playTrack("student");
    expect(FakeAudio.instances).toHaveLength(0);

    allowAudio = true;
    window.dispatchEvent(new Event("touchend"));
    await settle();

    const context = FakeContext.instances[0];
    expect(context.resume).toHaveBeenCalled();
    expect(context.silentSounds).toBe(1);
    expect(FakeAudio.instances.map((a) => a.src)).toEqual([
      "/music/student-1.mp3"
    ]);
    expect(FakeAudio.instances[0].paused).toBe(false);
  });

  it("tries again on the next tap when the browser refused the song", async () => {
    const music = await loadMusic();
    music.playTrack("lobby");

    // A press iOS doesn't accept as permission: play() is refused.
    window.dispatchEvent(new Event("pointerdown"));
    await settle();
    const song = FakeAudio.instances[0];
    expect(song.play).toHaveBeenCalledTimes(1);
    expect(song.paused).toBe(true);

    // The finished tap is accepted.
    allowAudio = true;
    window.dispatchEvent(new Event("click"));
    await settle();
    expect(song.play).toHaveBeenCalledTimes(2);
    expect(song.paused).toBe(false);
    expect(FakeAudio.instances).toHaveLength(1);
  });

  it("restarts the music after the phone paused it in the background", async () => {
    const music = await loadMusic();
    music.playTrack("battle");
    allowAudio = true;
    window.dispatchEvent(new Event("touchend"));
    await settle();
    const song = FakeAudio.instances[0];
    const context = FakeContext.instances[0];
    expect(song.paused).toBe(false);

    // Back from another app: iOS paused the element and the context.
    song.pause();
    context.state = "suspended";
    window.dispatchEvent(new Event("touchend"));
    await settle();

    expect(context.state).toBe("running");
    expect(song.paused).toBe(false);
  });

  it("does nothing extra once the music is playing", async () => {
    const music = await loadMusic();
    music.playTrack("calm");
    allowAudio = true;
    window.dispatchEvent(new Event("click"));
    await settle();
    const song = FakeAudio.instances[0];
    const context = FakeContext.instances[0];

    window.dispatchEvent(new Event("click"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    await settle();

    expect(song.play).toHaveBeenCalledTimes(1);
    expect(context.silentSounds).toBe(1);
  });
});
