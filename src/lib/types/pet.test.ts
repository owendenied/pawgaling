import { describe, expect, it } from "vitest";

import {
  BODY_REGIONS,
  bodyRegionFromNumber,
  bodyRegionNumber,
} from "./body-regions";
import { avatarTraitsSchema } from "./pet";

const traits = {
  coatPrimary: "#C68642",
  coatSecondary: "#FFF7EC",
  pattern: 0,
  ears: 0,
  tail: 0,
  build: 1,
};

describe("avatarTraitsSchema", () => {
  it("accepts variant numbers the avatar doesn't know yet", () => {
    expect(
      avatarTraitsSchema.safeParse({ ...traits, pattern: 7 }).success,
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
