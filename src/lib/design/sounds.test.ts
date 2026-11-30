import { afterEach, describe, expect, it, vi } from "vitest";

import { SCREEN_MOODS } from "./moods";
import { playSound, SOUND_NAMES, soundAllowed, SOUNDS } from "./sounds";

describe("soundAllowed", () => {
  it("plays only in the pet's world and in flows", () => {
    expect(soundAllowed(true, "petWorld")).toBe(true);
    expect(soundAllowed(true, "flow")).toBe(true);
    expect(soundAllowed(true, "results")).toBe(false);
    expect(soundAllowed(true, "emergency")).toBe(false);
  });

  it("never plays with the owner's sound setting off", () => {
    for (const mood of SCREEN_MOODS) {
      expect(soundAllowed(false, mood)).toBe(false);
    }
  });
});

describe("SOUNDS", () => {
  it("keeps every sound short", () => {
    for (const name of SOUND_NAMES) {
      const end = Math.max(
        ...SOUNDS[name].map((tone) => tone.at + tone.duration),
      );
      expect(end).toBeLessThanOrEqual(0.5);
    }
  });
});

describe("playSound", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does nothing where Web Audio is missing", () => {
    vi.stubGlobal("AudioContext", undefined);
    expect(() => playSound("tap")).not.toThrow();
  });
});
