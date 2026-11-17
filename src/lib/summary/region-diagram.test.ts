import { describe, expect, it } from "vitest";

import { BODY_REGIONS } from "@/lib/types/body-regions";

import { DIAGRAM_PARTS } from "./region-diagram";

describe("DIAGRAM_PARTS", () => {
  it("has a shape for every body region, so any picked region can show", () => {
    const drawn = new Set(DIAGRAM_PARTS.map((part) => part.region));
    expect([...drawn].sort()).toEqual([...BODY_REGIONS].sort());
  });

  it("is plain path data: move, line, curve, arc and close only", () => {
    for (const part of DIAGRAM_PARTS) {
      expect(part.d).toMatch(/^M[\d. HVLQAZ-]+$/);
      expect(part.d.trim().endsWith("Z")).toBe(true);
    }
  });

  it("draws the far legs before everything else", () => {
    const far = DIAGRAM_PARTS.filter((part) => part.far);
    expect(far.map((part) => part.region).sort()).toEqual([
      "back_right_leg",
      "front_right_leg",
    ]);
    expect(DIAGRAM_PARTS.slice(0, far.length).every((part) => part.far)).toBe(
      true,
    );
  });
});
