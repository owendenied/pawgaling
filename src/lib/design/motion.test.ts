import { describe, expect, it } from "vitest";

import { SCREEN_MOODS } from "./moods";
import {
  enter,
  springs,
  staggerDelay,
  STAGGER_SECONDS,
  transitionForMood,
} from "./motion";

describe("transitionForMood", () => {
  it("plays springs as designed in the pet's world", () => {
    expect(transitionForMood("petWorld", "bouncy")).toEqual(springs.bouncy);
  });

  it("plays springs as designed in guided flows", () => {
    expect(transitionForMood("flow", "celebrate")).toEqual(springs.celebrate);
  });

  it("removes all bounce on results screens", () => {
    for (const spring of Object.keys(springs) as (keyof typeof springs)[]) {
      expect(transitionForMood("results", spring)).toEqual(springs.gentle);
    }
  });

  it("makes everything instant in an emergency", () => {
    expect(transitionForMood("emergency", "bouncy")).toEqual({ duration: 0 });
  });

  it("has a rule for every mood", () => {
    for (const mood of SCREEN_MOODS) {
      expect(transitionForMood(mood, "snappy")).toBeDefined();
    }
  });
});

describe("staggerDelay", () => {
  it("staggers by 40ms and stops after six items", () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(2)).toBeCloseTo(2 * STAGGER_SECONDS);
    expect(staggerDelay(5)).toBeCloseTo(staggerDelay(40));
  });
});

describe("enter presets", () => {
  it("only animate transform and opacity", () => {
    const allowed = new Set(["opacity", "x", "y", "scale", "rotate"]);
    for (const preset of Object.values(enter)) {
      for (const state of Object.values(preset)) {
        for (const property of Object.keys(state)) {
          expect(allowed).toContain(property);
        }
      }
    }
  });
});
