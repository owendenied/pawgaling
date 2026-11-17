import { describe, expect, it } from "vitest";

import { approach, Blinker, gazeAt, idleEyes, IdleLife } from "./pet-life";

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

describe("IdleLife", () => {
  it("idles every 6–13 seconds, only while calm and content", () => {
    // Every draw is 0: a 6 s gap, then the first idle on the list.
    const idles = new IdleLife(sequence(0));
    expect(idles.update(5.9, "idle_happy", true)).toBeNull();
    expect(idles.update(0.2, "idle_happy", false)).toBeNull();
    expect(idles.update(0.2, "idle_worried", true)).toBeNull();
    expect(idles.update(0.2, "idle_unwell", true)).toBeNull();
    expect(idles.update(0.2, "idle_happy", true)).toBe("pant");
  });

  it("never plays the same idle twice running", () => {
    const idles = new IdleLife(sequence(0));
    expect(idles.update(6, "idle_happy", true)).toBe("pant");
    expect(idles.update(6, "idle_happy", true)).toBe("head_tilt");
    expect(idles.update(6, "idle_happy", true)).toBe("pant");
  });

  it("never pants unless the pet is happy", () => {
    const idles = new IdleLife(sequence(0, 0.99, 0, 0.5));
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const idle = idles.update(13, "idle_neutral", true);
      if (idle) seen.add(idle);
    }
    expect(seen.has("pant")).toBe(false);
    expect(seen.size).toBeGreaterThan(1);
  });

  it("keeps a tired pet to quiet idles", () => {
    const idles = new IdleLife(sequence(0, 0.99, 0, 0.5));
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const idle = idles.update(13, "low_energy", true);
      if (idle) seen.add(idle);
    }
    expect([...seen].sort()).toEqual(
      ["ear_flick", "glance_left", "glance_right", "yawn"].filter((name) =>
        seen.has(name),
      ),
    );
    expect(seen.has("pant") || seen.has("head_tilt")).toBe(false);
  });
});

describe("idleEyes", () => {
  it("shuts the eyes through the middle of a yawn", () => {
    expect(idleEyes("yawn", 0)).toBe(0);
    expect(idleEyes("yawn", 0.5)).toBeCloseTo(0.9);
    expect(idleEyes("yawn", 1)).toBe(0);
  });

  it("leaves the eyes open for every other idle", () => {
    expect(idleEyes("pant", 0.5)).toBe(0);
    expect(idleEyes("head_tilt", 0.5)).toBe(0);
  });
});

describe("IdleLife for a cat", () => {
  it("never pants, even when happy", () => {
    const idles = new IdleLife(sequence(0, 0.3, 0.6, 0.9), "cat");
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const idle = idles.update(13, "idle_happy", true);
      if (idle) seen.add(idle);
    }
    expect(seen.has("pant")).toBe(false);
    expect(seen.has("head_tilt")).toBe(true);
  });
});
