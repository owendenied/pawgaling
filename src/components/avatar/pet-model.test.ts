import { describe, expect, it } from "vitest";
import * as THREE from "three";

import { HIT_MESHES } from "@/lib/avatar/model-contract";
import { BODY_REGIONS } from "@/lib/types/body-regions";

import { regionOfFace, regionOfHit } from "./pet-model";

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

describe("regionOfFace", () => {
  // Three vertices: the first two on the belly (region 5), the third on
  // the back (region 6); one-hot across _regions0–2.
  function triangle(...regions: number[]) {
    const geometry = new THREE.BufferGeometry();
    for (let k = 0; k < 3; k++) {
      const values = new Float32Array(regions.length * 4);
      regions.forEach((region, vertex) => {
        if (Math.floor(region / 4) === k) values[vertex * 4 + (region % 4)] = 1;
      });
      geometry.setAttribute(
        `_regions${k}`,
        new THREE.BufferAttribute(values, 4),
      );
    }
    return geometry;
  }

  it("names the region most of the tapped triangle belongs to", () => {
    expect(regionOfFace(triangle(5, 5, 6), [0, 1, 2])).toBe("belly");
    expect(regionOfFace(triangle(5, 6, 6), [0, 1, 2])).toBe("back");
    expect(regionOfFace(triangle(11, 11, 11), [0, 1, 2])).toBe("tail");
  });

  it("is null for a mesh without region values", () => {
    expect(regionOfFace(new THREE.BufferGeometry(), [0, 1, 2])).toBeNull();
  });
});
