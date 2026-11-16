/*
 * The small things that make the 3D pet feel alive in the pet's world:
 * blinking, the head following the pointer, soft changes of expression
 * and the occasional glance around. Kept free of three.js and of real
 * time, so each is tested with a fixed random source and fixed steps.
 * None of them run on calm or emergency screens, or with reduced motion.
 */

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

export const GLANCES = ["glance_left", "glance_right"] as const;

/** Now and then, a glance around while the pet idles calmly. */
export class IdleGlances {
  private wait: number;

  constructor(private readonly random: Random = Math.random) {
    this.wait = this.gap();
  }

  private gap() {
    return 7 + this.random() * 8;
  }

  /**
   * Moves time on.
   *
   * @param dt - Seconds since the last call.
   * @param calm - Whether a glance fits now (idling, nothing else playing).
   * @returns The glance clip to play now, if any.
   */
  update(dt: number, calm: boolean): (typeof GLANCES)[number] | null {
    if (!calm) return null;
    this.wait -= dt;
    if (this.wait > 0) return null;
    this.wait = this.gap();
    return GLANCES[this.random() < 0.5 ? 0 : 1];
  }
}
