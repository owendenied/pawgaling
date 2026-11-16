import { describe, expect, it } from "vitest";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { MASKED_PATTERNS, SHAPE_KEYS } from "@/lib/avatar/model-contract";
import { bodyRegionNumber } from "@/lib/types/body-regions";
import {
  AVATAR_BUILDS,
  AVATAR_COAT_TYPES,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
} from "@/lib/types/pet";

import { blushFor, modelLook } from "./model-look";
import {
  AVATAR_MOODS,
  type PetAvatarState,
  type PetAvatarTraits,
} from "./types";

const BANTAY: PetAvatarTraits & PetAvatarState = {
  species: "dog",
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: AVATAR_PATTERNS.patches,
  ears: 1,
  tail: 1,
  build: AVATAR_BUILDS.medium,
  health: 100,
  energy: 90,
  mood: AVATAR_MOODS.happy,
  bandage: 0,
  examined: false,
};

describe("modelLook", () => {
  it("shows the body, the chosen ears and tail, the collar and its tag", () => {
    expect([...modelLook(BANTAY).visible].sort()).toEqual(
      ["Body", "Charm_tag", "Collar", "Ears_1", "Tail_1"].sort(),
    );
  });

  it("falls back to the first variant for numbers it doesn't know", () => {
    const look = modelLook({ ...BANTAY, ears: 42, tail: -1 });
    expect(look.visible.has("Ears_0")).toBe(true);
    expect(look.visible.has("Tail_0")).toBe(true);
  });

  it("shows the accessories the owner picked, and no charm for none", () => {
    const look = modelLook({
      ...BANTAY,
      customSkin: { bandana: true, recoveryCone: true, charm: "none" },
    });
    expect(look.visible.has("Bandana")).toBe(true);
    expect(look.visible.has("RecoveryCone")).toBe(true);
    expect([...look.visible].some((name) => name.startsWith("Charm_"))).toBe(
      false,
    );
  });

  it("puts the bandage on the requested region", () => {
    const look = modelLook({
      ...BANTAY,
      bandage: bodyRegionNumber("back_left_leg"),
    });
    expect(look.visible.has("Bandage_back_left_leg")).toBe(true);
  });

  it("turns each shape trait into its shape key, and only that one", () => {
    const look = modelLook({
      ...BANTAY,
      build: AVATAR_BUILDS.large,
      figure: AVATAR_FIGURES.shortLegs,
      muzzle: AVATAR_MUZZLES.bearded,
      coatType: AVATAR_COAT_TYPES.wire,
      mood: AVATAR_MOODS.neutral,
    });
    expect(look.influences).toEqual({
      build_large: 1,
      figure_shortLegs: 1,
      muzzle_bearded: 1,
      coat_wire: 1,
    });
    for (const key of Object.keys(look.influences)) {
      expect(SHAPE_KEYS).toContain(key);
    }
  });

  it("sits a seated pet instead of reshaping it", () => {
    const look = modelLook({ ...BANTAY, figure: AVATAR_FIGURES.seated });
    expect(look.pose).toBe("pose_sit");
    expect(Object.keys(look.influences)).not.toContain("figure_seated");
  });

  it("shows the mood on the face and in the idle", () => {
    expect(modelLook(BANTAY)).toMatchObject({
      influences: { face_happy: 1 },
      mood: "idle_happy",
    });
    expect(modelLook({ ...BANTAY, mood: AVATAR_MOODS.unwell })).toMatchObject({
      influences: { face_unwell: 1 },
      mood: "idle_unwell",
    });
    expect(
      modelLook({ ...BANTAY, mood: AVATAR_MOODS.neutral, energy: 20 }).mood,
    ).toBe("low_energy");
    expect(modelLook({ ...BANTAY, examined: true }).mood).toBe("examined");
  });

  it("finds each pattern's channel, and none for solid or an unknown pattern", () => {
    expect(modelLook(BANTAY).pattern).toEqual({ set: 0, channel: 0 });
    expect(
      modelLook({ ...BANTAY, pattern: AVATAR_PATTERNS.custom }).pattern,
    ).toEqual({
      set: Math.floor((MASKED_PATTERNS.length - 1) / 4),
      channel: (MASKED_PATTERNS.length - 1) % 4,
    });
    expect(
      modelLook({ ...BANTAY, pattern: AVATAR_PATTERNS.solid }).pattern,
    ).toBeNull();
    expect(modelLook({ ...BANTAY, pattern: 99 }).pattern).toBeNull();
  });

  it("colours markings and eyes like the SVG pet", () => {
    const look = modelLook({
      ...BANTAY,
      markings: ["blaze", "socks"],
      eyeColorLeft: "#3A7BD5",
    });
    expect(look.markings).toEqual([false, false, true, true]);
    expect(look.colors.markings[2]).toBe(BRAND_COLORS.muzzle);
    expect(look.colors.markings[3]).toBe(BRAND_COLORS.white);
    expect(look.colors.irisLeft).toBe("#3A7BD5");
    expect(look.colors.irisRight).toBe(BRAND_COLORS.ink);
  });

  it("idles slower as energy drops", () => {
    expect(modelLook({ ...BANTAY, energy: 100 }).pace).toBe(1);
    expect(modelLook({ ...BANTAY, energy: 0 }).pace).toBeCloseTo(0.55);
    expect(modelLook({ ...BANTAY, energy: Number.NaN }).pace).toBe(1);
  });

  it("fades the coat toward white as health drops", () => {
    const well = modelLook(BANTAY).colors.primary;
    const unwell = modelLook({ ...BANTAY, health: 20 }).colors.primary;
    expect(unwell).not.toBe(well);
    expect(modelLook({ ...BANTAY, health: Number.NaN }).colors.primary).toBe(
      well,
    );
  });
});

describe("blushFor", () => {
  it("blushes about half on a light coat and not at all on a dark one", () => {
    expect(blushFor("#ffffff")).toBeCloseTo(0.55, 2);
    expect(blushFor("#2e2a2a")).toBe(0);
  });

  it("blushes more the lighter the coat", () => {
    expect(blushFor("#d9a35b")).toBeGreaterThan(blushFor("#6b4a2e"));
  });
});
