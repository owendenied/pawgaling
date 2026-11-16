import { describe, expect, it } from "vitest";

import { approach, Blinker, gazeAt, IdleGlances } from "./pet-life";

// A fixed sequence of "random" numbers, repeating.
function sequence(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

function run(blinker: Blinker, seconds: number, step = 1 / 60) {
  const weights: number[] = [];
  for (let t = 0; t < seconds; t += step) weights.push(blinker.update(step));
  return weights;
}

describe("Blinker", () => {
  it("waits 2–6 seconds, then closes and opens the eyes within a fifth of a second", () => {
    // 0.5 → first gap of 4 s.
    const weights = run(new Blinker(sequence(0.5, 0.9)), 4.4);
    const firstClosed = weights.findIndex((w) => w > 0) / 60;
    expect(firstClosed).toBeGreaterThan(3.9);
    expect(firstClosed).toBeLessThan(4.1);
    expect(Math.max(...weights)).toBeGreaterThan(0.9);
    expect(weights.filter((w) => w > 0).length / 60).toBeLessThan(0.2);
    expect(weights.at(-1)).toBe(0);
  });

  it("sometimes blinks twice in a row", () => {
    // Gap 2 s, then 0.1 < 0.2 asks for a second blink straight after.
    const weights = run(new Blinker(sequence(0, 0.1, 0.99)), 3);
    let blinks = 0;
    for (let i = 1; i < weights.length; i++) {
      if (weights[i] > 0 && weights[i - 1] === 0) blinks++;
    }
    expect(blinks).toBe(2);
  });
});

describe("approach", () => {
  it("covers the same share of the way whatever the frame rate", () => {
    let fast = 0;
    for (let i = 0; i < 6; i++) fast = approach(fast, 1, 1 / 60);
    const slow = approach(0, 1, 6 / 60);
    expect(fast).toBeCloseTo(slow, 6);
    expect(approach(0.4, 0.4, 1)).toBe(0.4);
  });
});

describe("gazeAt", () => {
  it("turns toward the pointer, within limits", () => {
    expect(gazeAt({ x: 0.5, y: 0 }, 0).yaw).toBeCloseTo(0.3);
    expect(gazeAt({ x: 5, y: -5 }, 0)).toEqual({ yaw: 0.5, pitch: 0.25 });
    // Above the pet: the head lifts (negative bends it back).
    expect(gazeAt({ x: 0, y: 1 }, 0).pitch).toBeLessThan(0);
  });

  it("looks ahead again with no pointer, or after 3 still seconds", () => {
    expect(gazeAt(null, 0)).toEqual({ yaw: 0, pitch: 0 });
    expect(gazeAt({ x: 1, y: 1 }, 3.5)).toEqual({ yaw: 0, pitch: 0 });
  });
});

describe("IdleGlances", () => {
  it("glances every 7–15 seconds, only while calm", () => {
    // First gap 7 s; then the next gap draws 0, and the pick draws 0.7.
    const glances = new IdleGlances(sequence(0, 0, 0.7));
    expect(glances.update(6.9, true)).toBeNull();
    expect(glances.update(0.2, false)).toBeNull();
    expect(glances.update(0.2, true)).toBe("glance_right");
  });
});
