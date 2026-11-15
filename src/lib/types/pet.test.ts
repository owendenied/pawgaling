import { describe, expect, it } from "vitest";

import {
  avatarPresetNames,
  defaultAvatarTraits,
  getAvatarPreset,
} from "@/lib/pets/avatar-presets";

import {
  BODY_REGIONS,
  bodyRegionFromNumber,
  bodyRegionNumber,
} from "./body-regions";
import {
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
  avatarTraitsSchema,
} from "./pet";

const traits = {
  coatPrimary: "#C68642",
  coatSecondary: "#FFF7EC",
  pattern: 0,
  ears: 0,
  tail: 0,
  build: 1,
};

describe("avatarTraitsSchema", () => {
  it("adds defaults to the original saved shape", () => {
    expect(avatarTraitsSchema.parse(traits)).toEqual({
      ...traits,
      figure: AVATAR_FIGURES.side,
      muzzle: AVATAR_MUZZLES.standard,
      coatType: AVATAR_COAT_TYPES.smooth,
      coatTertiary: null,
      eyeColorLeft: null,
      eyeColorRight: null,
      markings: [],
      customSkin: { bandana: false, charm: "tag", recoveryCone: false },
    });
  });

  it("accepts variant numbers the avatar doesn't know yet", () => {
    expect(
      avatarTraitsSchema.safeParse({ ...traits, pattern: 99, muzzle: 99 })
        .success,
    ).toBe(true);
  });

  it("rejects negative or fractional variants", () => {
    expect(avatarTraitsSchema.safeParse({ ...traits, ears: -1 }).success).toBe(
      false,
    );
    expect(avatarTraitsSchema.safeParse({ ...traits, tail: 0.5 }).success).toBe(
      false,
    );
  });

  it("only accepts 6-digit hex coat colors", () => {
    expect(
      avatarTraitsSchema.safeParse({ ...traits, coatPrimary: "brown" }).success,
    ).toBe(false);
    expect(
      avatarTraitsSchema.safeParse({ ...traits, coatPrimary: "#fff" }).success,
    ).toBe(false);
  });

  it("preserves independently selected traits and custom accessories", () => {
    const mix = {
      ...traits,
      figure: AVATAR_FIGURES.stocky,
      pattern: AVATAR_PATTERNS.calico,
      ears: AVATAR_EARS.cat.hound,
      tail: AVATAR_TAILS.cat.curled,
      muzzle: AVATAR_MUZZLES.long,
      coatType: AVATAR_COAT_TYPES.curly,
      coatTertiary: "#EA6639",
      eyeColorLeft: "#6195C6",
      eyeColorRight: "#B9893F",
      markings: ["eyebrows", "blaze", "socks"],
      customSkin: { bandana: true, charm: "star", recoveryCone: true },
    };
    expect(avatarTraitsSchema.parse(mix)).toEqual(mix);
    expect(
      avatarTraitsSchema.parse({ ...traits, customSkin: { bandana: true } })
        .customSkin,
    ).toEqual({
      bandana: true,
      charm: "tag",
      recoveryCone: false,
    });
  });

  it.each([
    { coatType: 0.5 },
    { coatTertiary: "#abc" },
    { eyeColorRight: "blue" },
    { markings: ["stripes"] },
    { customSkin: { charm: "moon" } },
  ])("rejects invalid expanded traits %o", (invalid) => {
    expect(
      avatarTraitsSchema.safeParse({ ...traits, ...invalid }).success,
    ).toBe(false);
  });
});

describe("avatar breed presets", () => {
  it.each([
    [
      "dog",
      [
        "Aspin",
        "Shih Tzu",
        "Pomeranian",
        "Golden Retriever",
        "Labrador",
        "Siberian Husky",
        "Pug",
        "French Bulldog",
        "Chihuahua",
        "Beagle",
        "Chow Chow",
        "Belgian Malinois",
        "Dachshund",
        "Poodle",
      ],
    ],
    [
      "cat",
      [
        "Puspin",
        "Persian",
        "Siamese",
        "British Shorthair",
        "Maine Coon",
        "Ragdoll",
      ],
    ],
  ] as const)("covers common %s breeds", (species, breeds) => {
    for (const breed of breeds) {
      expect(getAvatarPreset(species, breed), breed).not.toBeNull();
    }
    for (const breed of avatarPresetNames(species)) {
      expect(
        avatarTraitsSchema.safeParse(getAvatarPreset(species, breed)).success,
        breed,
      ).toBe(true);
    }
  });

  it("gives local breeds characteristic starting shapes and keeps unknown breeds editable", () => {
    expect(getAvatarPreset("dog", "Asong Pinoy")).toMatchObject({
      ears: AVATAR_EARS.dog.button,
      tail: AVATAR_TAILS.dog.curled,
    });
    expect(getAvatarPreset("cat", " PUSPIN ")).toMatchObject({
      tail: AVATAR_TAILS.cat.kinked,
      pattern: AVATAR_PATTERNS.tabby,
    });
    expect(getAvatarPreset("cat", "Aspin")).toBeNull();
    expect(getAvatarPreset("dog", "Poodle–Aspin mix")).toBeNull();
    expect(defaultAvatarTraits("dog", "Poodle–Aspin mix")).toEqual(
      defaultAvatarTraits("dog"),
    );
  });
});

describe("body region numbers", () => {
  it("uses 0 for no bandage", () => {
    expect(bodyRegionNumber(null)).toBe(0);
    expect(bodyRegionFromNumber(0)).toBeNull();
  });

  it("numbers regions from 1 in a fixed order", () => {
    expect(bodyRegionNumber("head")).toBe(1);
    expect(bodyRegionNumber("tail")).toBe(12);
    for (const region of BODY_REGIONS) {
      expect(bodyRegionFromNumber(bodyRegionNumber(region))).toBe(region);
    }
  });

  it("treats unknown numbers as no region", () => {
    expect(bodyRegionFromNumber(99)).toBeNull();
    expect(bodyRegionFromNumber(-1)).toBeNull();
  });
});
