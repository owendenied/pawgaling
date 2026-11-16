import { describe, expect, it } from "vitest";

import { AVATAR_PATTERNS } from "@/lib/types/pet";

import { modelLook } from "./model-look";
import { portraitKey, portraitSize } from "./portrait-key";
import { AVATAR_MOODS } from "./types";

const BANTAY = modelLook({
  species: "dog",
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: AVATAR_PATTERNS.patches,
  ears: 1,
  tail: 1,
  build: 1,
  health: 100,
  energy: 90,
  mood: AVATAR_MOODS.happy,
  bandage: 0,
  examined: false,
});

describe("portraitSize", () => {
  it("rounds up to a shared size bucket, in device pixels", () => {
    expect(portraitSize(120, 1)).toBe(128);
    expect(portraitSize(120, 2)).toBe(256);
    expect(portraitSize(116, 2)).toBe(256);
  });

  it("caps the pixel ratio at 2 and the size at the largest bucket", () => {
    expect(portraitSize(120, 3)).toBe(256);
    expect(portraitSize(2000, 2)).toBe(512);
    expect(portraitSize(0, 0)).toBe(96);
  });
});

describe("portraitKey", () => {
  it("is the same for the same look, however the look was built", () => {
    const again = {
      ...BANTAY,
      visible: new Set([...BANTAY.visible].reverse()),
    };
    expect(portraitKey(again, "dog", 256, "m1")).toBe(
      portraitKey(BANTAY, "dog", 256, "m1"),
    );
  });

  it("changes with anything that shows, the size or the model", () => {
    const key = portraitKey(BANTAY, "dog", 256, "m1");
    const unwell = modelLook({
      species: "dog",
      coatPrimary: "#C68642",
      coatSecondary: "#F3E3C7",
      pattern: AVATAR_PATTERNS.patches,
      ears: 1,
      tail: 1,
      build: 1,
      health: 40,
      energy: 90,
      mood: AVATAR_MOODS.unwell,
      bandage: 0,
      examined: false,
    });
    expect(portraitKey(unwell, "dog", 256, "m1")).not.toBe(key);
    expect(portraitKey(BANTAY, "dog", 128, "m1")).not.toBe(key);
    expect(portraitKey(BANTAY, "dog", 256, "m2")).not.toBe(key);
    expect(key).toMatch(/^[a-z0-9-]+$/);
  });

  it("ignores what a still picture can't show, like the mood loop's pace", () => {
    expect(
      portraitKey(
        { ...BANTAY, pace: 0.6, mood: "low_energy" },
        "dog",
        256,
        "m1",
      ),
    ).toBe(portraitKey(BANTAY, "dog", 256, "m1"));
  });
});
