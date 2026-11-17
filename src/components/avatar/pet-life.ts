/*
 * The small things that make the 3D pet feel alive in the pet's world:
 * blinking, the head following the pointer, soft changes of expression
 * and, now and then, an idle (a glance around, a head tilt, panting…).
 * Kept free of three.js and of real time, so each is tested with a fixed
 * random source and fixed steps.
 * None of them run on calm or emergency screens, or with reduced motion.
 */

import type { Species } from "@/lib/types/common";

/** A number in [0, 1), like Math.random. */
export type Random = () => number;

const BLINK_S = 0.16;

/** Blinks every 2–6 seconds, sometimes twice in a row. */
export class Blinker {
  private wait: number;
  private elapsed = -1;
  private again = false;

  constructor(private readonly random: Random = Math.random) {
    this.wait = this.gap();
  }

  private gap() {
    return 2 + this.random() * 4;
  }

  /**
   * Moves time on.
   *
   * @param dt - Seconds since the last call.
   * @returns How closed the eyes are, 0–1 (the `blink` shape key).
   */
  update(dt: number): number {
    if (this.elapsed < 0) {
      this.wait -= dt;
      if (this.wait > 0) return 0;
      this.elapsed = 0;
      return 0;
    }
    this.elapsed += dt;
    const t = this.elapsed / BLINK_S;
    if (t < 1) return t < 0.5 ? t * 2 : (1 - t) * 2;
    this.elapsed = -1;
    if (!this.again && this.random() < 0.2) {
      this.again = true;
      this.wait = 0.12;
    } else {
      this.again = false;
      this.wait = this.gap();
    }
    return 0;
  }
}

/**
 * Eases a value toward a target, the same share of the way each second
 * whatever the frame rate.
 *
 * @param rate - Higher is faster; 8 covers most of the way in 0.3 s.
 */
export function approach(
  current: number,
  target: number,
  dt: number,
  rate = 8,
) {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export interface Gaze {
  /** Radians to the pet's left (+) or right (-). */
  yaw: number;
  /** Radians down (+) or up (-), as the head bone bends. */
  pitch: number;
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/**
 * Where the pet looks for a pointer position. The pointer is measured from
 * the pet's centre in half-screens (-1…1, y up). After 3 seconds without
 * a move, or with no pointer, the pet looks ahead again.
 */
export function gazeAt(
  pointer: { x: number; y: number } | null,
  stillFor: number,
): Gaze {
  if (!pointer || stillFor > 3) return { yaw: 0, pitch: 0 };
  return {
    yaw: clamp(pointer.x * 0.6, -0.5, 0.5),
    pitch: clamp(-pointer.y * 0.35, -0.3, 0.25),
  };
}

export type Idle =
  | "glance_left"
  | "glance_right"
  | "pant"
  | "head_tilt"
  | "sniff"
  | "yawn"
  | "ear_flick";

/**
 * Which idles fit each mood loop, and how often (relative weights). A
 * worried or unwell pet doesn't idle, and only a happy one pants, so
 * nothing the pet does could be read as a symptom or as making light of
 * one.
 */
export const IDLES: Partial<Record<string, readonly [Idle, number][]>> = {
  idle_happy: [
    ["pant", 3],
    ["head_tilt", 3],
    ["ear_flick", 2],
    ["glance_left", 2],
    ["glance_right", 2],
    ["sniff", 1],
  ],
  idle_neutral: [
    ["head_tilt", 2],
    ["sniff", 2],
    ["ear_flick", 2],
    ["glance_left", 2],
    ["glance_right", 2],
    ["yawn", 1],
  ],
  // A tired or recovering pet: quiet things only.
  low_energy: [
    ["glance_left", 2],
    ["glance_right", 2],
    ["ear_flick", 2],
    ["yawn", 1],
  ],
};

/**
 * Idles a species never plays. A cat panting can be a sign of trouble, so
 * the avatar never does it for fun.
 */
export const NEVER: Record<Species, readonly Idle[]> = {
  dog: [],
  cat: ["pant"],
};

/** Now and then, an idle that fits the pet's mood; never one twice running. */
export class IdleLife {
  private wait: number;
  private last: Idle | null = null;

  constructor(
    private readonly random: Random = Math.random,
    private readonly species: Species = "dog",
  ) {
    this.wait = this.gap();
  }

  private gap() {
    return 6 + this.random() * 7;
  }

  /**
   * Moves time on.
   *
   * @param dt - Seconds since the last call.
   * @param mood - The mood loop playing.
   * @param calm - Whether an idle fits now (nothing else playing, nobody
   *   moving the pointer).
   * @returns The idle clip to play now, if any.
   */
  update(dt: number, mood: string, calm: boolean): Idle | null {
    const choices = IDLES[mood]?.filter(
      ([name]) => name !== this.last && !NEVER[this.species].includes(name),
    );
    if (!calm || !choices?.length) return null;
    this.wait -= dt;
    if (this.wait > 0) return null;
    this.wait = this.gap();
    const total = choices.reduce((sum, [, weight]) => sum + weight, 0);
    let pick = this.random() * total;
    for (const [name, weight] of choices) {
      pick -= weight;
      if (pick < 0) return (this.last = name);
    }
    return (this.last = choices[choices.length - 1][0]);
  }
}

/**
 * How shut the eyes are during an idle, 0–1: a yawn closes them, easing
 * shut and open again around the big middle of it.
 *
 * @param clip - The idle playing.
 * @param progress - How far through it, 0–1.
 */
export function idleEyes(clip: string, progress: number): number {
  if (clip !== "yawn") return 0;
  const t = Math.min(1, Math.max(0, progress));
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (t < 0.3) return 0.9 * ease(t / 0.3);
  if (t > 0.7) return 0.9 * ease((1 - t) / 0.3);
  return 0.9;
}
