import { describe, expect, it } from "vitest";

import { HIT_MESHES } from "@/lib/avatar/model-contract";
import { BODY_REGIONS } from "@/lib/types/body-regions";

import { regionOfHit } from "./pet-model";

describe("regionOfHit", () => {
  it("names the body region of each tap area, the same as the region pills", () => {
    expect(HIT_MESHES.map(regionOfHit)).toEqual([...BODY_REGIONS]);
    expect(regionOfHit("Hit_back_left_leg")).toBe("back_left_leg");
  });

  it("is null for any other mesh", () => {
    expect(regionOfHit("Body")).toBeNull();
    expect(regionOfHit("Bandage_head")).toBeNull();
    expect(regionOfHit("")).toBeNull();
  });
});
