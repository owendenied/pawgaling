import { describe, expect, it } from "vitest";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { BODY_REGIONS, bodyRegionNumber } from "@/lib/types/body-regions";
import {
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
} from "@/lib/types/pet";

import { relativeLuminance } from "../parts/coat";
import type { PetAvatarState, PetAvatarTraits } from "../types";
import {
  RIVE_CAT,
  RIVE_CAT_READY,
  RIVE_DOG,
  RIVE_DOG_READY,
  riveDogSceneSupports,
  riveDogSupports,
  riveDogValues,
  rivePetConfig,
  rivePetSceneSupports,
  rivePetSupports,
  rivePetValues,
} from "./dog-view-model";

const DOG_BASE: PetAvatarTraits = {
  species: "dog",
  coatPrimary: "#e8944f",
  coatSecondary: "#7a4a2a",
  pattern: AVATAR_PATTERNS.solid,
  ears: 0,
  tail: 0,
  build: 1,
};

const CAT_BASE: PetAvatarTraits = {
  species: "cat",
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

describe("rivePetConfig & rollout gates", () => {
  it("enables both dog and cat live Rive gates", () => {
    expect(RIVE_DOG_READY).toBe(true);
    expect(RIVE_CAT_READY).toBe(true);
  });

  it("maps species to its published .riv artboard config", () => {
    expect(rivePetConfig("dog")).toEqual(RIVE_DOG);
    expect(rivePetConfig("cat")).toEqual(RIVE_CAT);
    expect(RIVE_CAT).toEqual({
      src: "/rive/cat.riv",
      artboard: "Cat",
      stateMachine: "Pet",
      viewModel: "Pet",
    });
  });
});

describe("riveDogSupports", () => {
  it("enables supported dogs and keeps cats scoped to rivePetSupports", () => {
    expect(riveDogSupports(DOG_BASE)).toBe(true);
    expect(
      riveDogSupports({
        ...DOG_BASE,
        ears: 3,
        tail: 2,
        muzzle: 1,
        coatType: 2,
        customSkin: { bandana: true, charm: "tag", recoveryCone: true },
      }),
    ).toBe(true);
    expect(
      riveDogSupports({ ...DOG_BASE, figure: AVATAR_FIGURES.seated }),
    ).toBe(true);
    expect(riveDogSupports(CAT_BASE)).toBe(false);
  });
});

describe("riveDogSceneSupports", () => {
  it("draws the base dog", () => {
    expect(riveDogSceneSupports(DOG_BASE)).toBe(true);
  });

  it("leaves cats and unsupported dog pairings to the SVG pet", () => {
    expect(riveDogSceneSupports(CAT_BASE)).toBe(false);
    const seated = { ...DOG_BASE, figure: AVATAR_FIGURES.seated };
    expect(
      riveDogSceneSupports(seated, bodyRegionNumber("back_left_leg")),
    ).toBe(false);
    expect(
      riveDogSceneSupports({
        ...DOG_BASE,
        muzzle: AVATAR_MUZZLES.long,
        markings: ["muzzleMask"],
      }),
    ).toBe(false);
  });

  it("draws every dog ear and tail shape", () => {
    for (const ears of Object.values(AVATAR_EARS.dog)) {
      expect(riveDogSceneSupports({ ...DOG_BASE, ears })).toBe(true);
    }
    for (const tail of Object.values(AVATAR_TAILS.dog)) {
      expect(riveDogSceneSupports({ ...DOG_BASE, tail })).toBe(true);
    }
    expect(riveDogSceneSupports({ ...DOG_BASE, ears: 8 })).toBe(false);
  });

  it("draws every muzzle, coat type, figure, bandana and cone", () => {
    for (const muzzle of Object.values(AVATAR_MUZZLES)) {
      expect(riveDogSceneSupports({ ...DOG_BASE, muzzle })).toBe(true);
    }
    for (const coatType of Object.values(AVATAR_COAT_TYPES)) {
      expect(riveDogSceneSupports({ ...DOG_BASE, coatType })).toBe(true);
    }
    for (const figure of Object.values(AVATAR_FIGURES)) {
      expect(riveDogSceneSupports({ ...DOG_BASE, figure })).toBe(true);
    }
    const skin = { bandana: true, charm: "tag", recoveryCone: true } as const;
    expect(riveDogSceneSupports({ ...DOG_BASE, customSkin: skin })).toBe(true);
    expect(
      riveDogSceneSupports(
        { ...DOG_BASE, figure: AVATAR_FIGURES.seated },
        bodyRegionNumber("ears"),
      ),
    ).toBe(true);
  });
});

describe("rivePetSupports & rivePetSceneSupports", () => {
  it("supports both dogs and cats when live gates are enabled", () => {
    expect(rivePetSupports(DOG_BASE)).toBe(true);
    expect(rivePetSupports(CAT_BASE)).toBe(true);
  });

  it("supports every cat ear, tail, muzzle, coat type and figure", () => {
    for (const ears of Object.values(AVATAR_EARS.cat)) {
      expect(rivePetSupports({ ...CAT_BASE, ears })).toBe(true);
    }
    for (const tail of Object.values(AVATAR_TAILS.cat)) {
      expect(rivePetSupports({ ...CAT_BASE, tail })).toBe(true);
    }
    for (const muzzle of Object.values(AVATAR_MUZZLES)) {
      expect(rivePetSupports({ ...CAT_BASE, muzzle })).toBe(true);
    }
    for (const coatType of Object.values(AVATAR_COAT_TYPES)) {
      expect(rivePetSupports({ ...CAT_BASE, coatType })).toBe(true);
    }
    for (const figure of Object.values(AVATAR_FIGURES)) {
      expect(rivePetSupports({ ...CAT_BASE, figure })).toBe(true);
    }
    expect(rivePetSceneSupports({ ...CAT_BASE, ears: 99 })).toBe(false);
    expect(rivePetSceneSupports({ ...CAT_BASE, tail: 99 })).toBe(false);
  });

  it("supports muzzleMask on all 5 cat muzzles", () => {
    for (const muzzle of Object.values(AVATAR_MUZZLES)) {
      expect(
        rivePetSupports({
          ...CAT_BASE,
          muzzle,
          markings: ["muzzleMask"],
        }),
      ).toBe(true);
    }
  });

  it("supports all 12 body-region bandages on seated cats", () => {
    const seatedCat = { ...CAT_BASE, figure: AVATAR_FIGURES.seated };
    for (const region of BODY_REGIONS) {
      expect(rivePetSupports(seatedCat, bodyRegionNumber(region))).toBe(true);
    }
  });
});

describe("riveDogValues / rivePetValues (Dog)", () => {
  it("passes the coat, state and contract numbers through", () => {
    const values = riveDogValues(
      { ...DOG_BASE, pattern: AVATAR_PATTERNS.spotted, markings: ["socks"] },
      { ...WELL, mood: 3, bandage: 10, healing: 0.4, examined: true },
    );
    expect(values.colors.coat).toBe("#e8944f");
    expect(values.colors.patternColor).toBe("#7a4a2a");
    expect(values.colors.nose).toBe("#4f2822");
    expect(values.colors.ear).not.toBe("#e8944f");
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
    const well = riveDogValues(DOG_BASE, WELL).colors.coat;
    const sick = riveDogValues(DOG_BASE, { ...WELL, health: 20 }).colors.coat;
    expect(sick).not.toBe(well);
  });

  it("keeps the muzzle and chest light on a light coat", () => {
    const cream = riveDogValues({ ...DOG_BASE, coatPrimary: "#f8f4ee" }, WELL)
      .colors.cream;
    expect(cream).toBe(BRAND_COLORS.white);
  });

  it("gives a pointed dog its point colour on the ears", () => {
    const values = riveDogValues(
      { ...DOG_BASE, pattern: AVATAR_PATTERNS.pointed },
      WELL,
    );
    expect(values.colors.ear).toBe(values.colors.patternColor);
  });

  it("sends the muzzle and neckwear", () => {
    const skin = { charm: "tag", bandana: true, recoveryCone: true } as const;
    const values = riveDogValues(
      { ...DOG_BASE, muzzle: 3, customSkin: skin },
      WELL,
    );
    expect(values.numbers).toMatchObject({ muzzle: 3, neckwear: 3 });
    expect(values.colors.bandanaColor).toBe(BRAND_COLORS.ube);
  });

  it("uses the charm's index, defaulting to the tag", () => {
    const skin = { bandana: false, recoveryCone: false } as const;
    expect(
      riveDogValues(
        { ...DOG_BASE, customSkin: { ...skin, charm: "star" } },
        WELL,
      ).numbers.charm,
    ).toBe(2);
    expect(
      riveDogValues(
        { ...DOG_BASE, customSkin: { ...skin, charm: "none" } },
        WELL,
      ).numbers.charm,
    ).toBe(3);
  });
});

describe("rivePetValues (Cat)", () => {
  it("keeps non-pointed cat ears in the primary coat colour (never darkened like dogs)", () => {
    const values = rivePetValues(CAT_BASE, WELL);
    expect(values.colors.ear).toBe(values.colors.coat);
    expect(values.colors.ear).toBe("#e8944f");
  });

  it("gives pointed cats their point colour on the ears", () => {
    const values = rivePetValues(
      {
        ...CAT_BASE,
        coatPrimary: "#f5e6d3",
        coatSecondary: "#5e3e2f",
        pattern: AVATAR_PATTERNS.pointed,
      },
      WELL,
    );
    expect(values.colors.ear).toBe(values.colors.patternColor);
  });

  it("uses pink nose on light/mid non-pointed cats and muted rose-brown on dark or pointed cats", () => {
    expect(rivePetValues(CAT_BASE, WELL).colors.nose).toBe("#EA8E9A");
    expect(
      rivePetValues({ ...CAT_BASE, coatPrimary: "#f7f4ee" }, WELL).colors.nose,
    ).toBe("#EA8E9A");
    expect(
      rivePetValues({ ...CAT_BASE, coatPrimary: "#1f1d24" }, WELL).colors.nose,
    ).toBe("#8F4B58");
    expect(
      rivePetValues(
        {
          ...CAT_BASE,
          coatPrimary: "#f5e6d3",
          coatSecondary: "#5e3e2f",
          pattern: AVATAR_PATTERNS.pointed,
        },
        WELL,
      ).colors.nose,
    ).toBe("#8F4B58");
  });

  it("computes legible coatShade (cat brows) across light, mid and dark coats", () => {
    const white = rivePetValues({ ...CAT_BASE, coatPrimary: "#f7f4ee" }, WELL);
    const orange = rivePetValues(CAT_BASE, WELL);
    const black = rivePetValues({ ...CAT_BASE, coatPrimary: "#1f1d24" }, WELL);

    // Light coat: darkened warm taupe so brows read clearly on white.
    expect(relativeLuminance(white.colors.coatShade)!).toBeLessThan(
      relativeLuminance(white.colors.coat)!,
    );
    // Mid coat: darkened primary.
    expect(relativeLuminance(orange.colors.coatShade)!).toBeLessThan(
      relativeLuminance(orange.colors.coat)!,
    );
    // Dark coat: lifted lighter than jet-black so brows stay visible.
    expect(relativeLuminance(black.colors.coatShade)!).toBeGreaterThan(
      relativeLuminance(black.colors.coat)!,
    );
  });

  it("computes subtle creamShade for white-coat whisker contrast", () => {
    const white = rivePetValues({ ...CAT_BASE, coatPrimary: "#f7f4ee" }, WELL);
    expect(white.colors.cream).toBe(BRAND_COLORS.white);
    expect(relativeLuminance(white.colors.creamShade)!).toBeLessThan(
      relativeLuminance(white.colors.cream)!,
    );
  });

  it("passes custom eye colours cleanly without altering coat or nose", () => {
    const values = rivePetValues(
      { ...CAT_BASE, coatPrimary: "#f7f4ee", eyeColorLeft: "#65ABC1" },
      WELL,
    );
    expect(values.colors.eye).toBe("#65ABC1");
    expect(values.colors.eyeRight).toBe("#65ABC1");
    expect(values.colors.nose).toBe("#EA8E9A");
    expect(values.colors.coatShade).not.toBe("#65ABC1");
  });

  it("maps independent eyeRight colour for heterochromia and falls back when omitted", () => {
    const oddEyed = rivePetValues(
      {
        ...CAT_BASE,
        eyeColorLeft: "#8FD3F4",
        eyeColorRight: "#C98A2C",
      },
      WELL,
    );
    expect(oddEyed.colors.eye).toBe("#8FD3F4");
    expect(oddEyed.colors.eyeRight).toBe("#C98A2C");

    const defaultEyes = rivePetValues(CAT_BASE, WELL);
    expect(defaultEyes.colors.eye).toBe("#4f2822");
    expect(defaultEyes.colors.eyeRight).toBe("#4f2822");
  });

  it("maps cat-exclusive charms bell, fish and bow to indices 4, 5 and 6", () => {
    const skin = { bandana: false, recoveryCone: false } as const;
    expect(
      rivePetValues(
        { ...CAT_BASE, customSkin: { ...skin, charm: "bell" } },
        WELL,
      ).numbers.charm,
    ).toBe(4);
    expect(
      rivePetValues(
        { ...CAT_BASE, customSkin: { ...skin, charm: "fish" } },
        WELL,
      ).numbers.charm,
    ).toBe(5);
    expect(
      rivePetValues(
        { ...CAT_BASE, customSkin: { ...skin, charm: "bow" } },
        WELL,
      ).numbers.charm,
    ).toBe(6);
  });
});
