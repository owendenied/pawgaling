import { describe, expect, it } from "vitest";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { bodyRegionNumber } from "@/lib/types/body-regions";
import { AVATAR_FIGURES, AVATAR_PATTERNS } from "@/lib/types/pet";

import type { PetAvatarState, PetAvatarTraits } from "../types";
import {
  riveDogSceneSupports,
  riveDogSupports,
  riveDogValues,
} from "./dog-view-model";

const BASE: PetAvatarTraits = {
  species: "dog",
  coatPrimary: "#e8944f",
  coatSecondary: "#7a4a2a",
  pattern: AVATAR_PATTERNS.solid,
  ears: 0,
  tail: 0,
  build: 1,
};
const WELL: PetAvatarState = {
  health: 100,
  energy: 90,
  mood: 0,
  bandage: 0,
  examined: false,
};

describe("riveDogSupports", () => {
  it("keeps every pet on the drawn SVG pet while gated off", () => {
    expect(riveDogSupports(BASE)).toBe(false);
    expect(
      riveDogSupports({
        ...BASE,
        ears: 3,
        tail: 2,
        muzzle: 1,
        coatType: 2,
        customSkin: { bandana: true, charm: "tag", recoveryCone: true },
      }),
    ).toBe(false);
    expect(riveDogSupports({ ...BASE, figure: AVATAR_FIGURES.seated })).toBe(
      false,
    );
    expect(riveDogSupports({ ...BASE, species: "cat" })).toBe(false);
  });
});

describe("riveDogSceneSupports", () => {
  it("draws the base dog", () => {
    expect(riveDogSceneSupports(BASE)).toBe(true);
  });

  it("leaves cats and traits the scene doesn't draw to the SVG pet", () => {
    expect(riveDogSceneSupports({ ...BASE, species: "cat" })).toBe(false);
    const seated = { ...BASE, figure: AVATAR_FIGURES.seated };
    expect(
      riveDogSceneSupports(seated, bodyRegionNumber("back_left_leg")),
    ).toBe(false);
    expect(
      riveDogSceneSupports({ ...BASE, muzzle: 2, markings: ["muzzleMask"] }),
    ).toBe(false);
  });

  it("draws every dog ear and tail shape", () => {
    for (let ears = 0; ears <= 7; ears++) {
      expect(riveDogSceneSupports({ ...BASE, ears })).toBe(true);
    }
    for (let tail = 0; tail <= 5; tail++) {
      expect(riveDogSceneSupports({ ...BASE, tail })).toBe(true);
    }
    expect(riveDogSceneSupports({ ...BASE, ears: 8 })).toBe(false);
  });

  it("draws every muzzle, the bandana and the cone", () => {
    for (let muzzle = 0; muzzle <= 4; muzzle++) {
      expect(riveDogSceneSupports({ ...BASE, muzzle })).toBe(true);
    }
    const skin = { bandana: true, charm: "tag", recoveryCone: true } as const;
    expect(riveDogSceneSupports({ ...BASE, customSkin: skin })).toBe(true);
  });

  it("draws every coat type and the sitting pose", () => {
    for (let coatType = 0; coatType <= 3; coatType++) {
      expect(riveDogSceneSupports({ ...BASE, coatType })).toBe(true);
    }
    const seated = { ...BASE, figure: AVATAR_FIGURES.seated };
    expect(riveDogSceneSupports(seated)).toBe(true);
    expect(riveDogSceneSupports(seated, bodyRegionNumber("ears"))).toBe(true);
  });

  it("draws the figures it has", () => {
    expect(
      riveDogSceneSupports({ ...BASE, figure: AVATAR_FIGURES.shortLegs }),
    ).toBe(true);
  });
});

describe("riveDogValues", () => {
  it("passes the coat, state and contract numbers through", () => {
    const values = riveDogValues(
      { ...BASE, pattern: AVATAR_PATTERNS.spotted, markings: ["socks"] },
      { ...WELL, mood: 3, bandage: 10, healing: 0.4, examined: true },
    );
    expect(values.colors.coat).toBe("#e8944f");
    expect(values.colors.patternColor).toBe("#7a4a2a");
    expect(values.numbers).toMatchObject({
      mood: 3,
      bandage: 10,
      healing: 0.4,
      pattern: AVATAR_PATTERNS.spotted,
      ears: 0,
      tail: 0,
      charm: 0,
      build: 1,
      figure: AVATAR_FIGURES.side,
    });
    expect(values.booleans).toMatchObject({
      examined: true,
      socks: true,
      blaze: false,
    });
  });

  it("pales the coat as health drops, like the drawn pet", () => {
    const well = riveDogValues(BASE, WELL).colors.coat;
    const sick = riveDogValues(BASE, { ...WELL, health: 20 }).colors.coat;
    expect(sick).not.toBe(well);
  });

  it("keeps the muzzle and chest light on a light coat", () => {
    const cream = riveDogValues({ ...BASE, coatPrimary: "#f8f4ee" }, WELL)
      .colors.cream;
    expect(cream).toBe(BRAND_COLORS.white);
  });

  it("gives a pointed coat its point colour on the ears", () => {
    const values = riveDogValues(
      { ...BASE, pattern: AVATAR_PATTERNS.pointed },
      WELL,
    );
    expect(values.colors.ear).toBe(values.colors.patternColor);
  });

  it("sends the muzzle and neckwear", () => {
    const skin = { charm: "tag", bandana: true, recoveryCone: true } as const;
    const values = riveDogValues(
      { ...BASE, muzzle: 3, customSkin: skin },
      WELL,
    );
    expect(values.numbers).toMatchObject({ muzzle: 3, neckwear: 3 });
    expect(values.colors.bandanaColor).toBe(BRAND_COLORS.ube);
  });

  it("uses the charm's index, defaulting to the tag", () => {
    const skin = { bandana: false, recoveryCone: false } as const;
    expect(
      riveDogValues({ ...BASE, customSkin: { ...skin, charm: "star" } }, WELL)
        .numbers.charm,
    ).toBe(2);
    expect(
      riveDogValues({ ...BASE, customSkin: { ...skin, charm: "none" } }, WELL)
        .numbers.charm,
    ).toBe(3);
  });
});
