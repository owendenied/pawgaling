/*
 * How sharp the 3D canvas draws (its pixel ratio), so a modest phone stays
 * smooth. It starts lower on a phone with little memory or few cores, and
 * the canvas steps it down further when frames slow (and back up when
 * there's room again).
 */

/** The sharpest the canvas ever draws: more costs a lot for little. */
export const MAX_DPR = 2;
/** The lowest: the screen's own pixels on most phones. */
export const LOW_DPR = 1;

/**
 * The pixel ratio a 3D canvas starts at on this device.
 *
 * @param device - The screen's pixel ratio, and the memory (GB) and cores
 *   the browser reports (either may be missing).
 * @returns 1 on a modest phone, otherwise the screen's own ratio, up to 2.
 */
export function startingDpr(device: {
  devicePixelRatio: number;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}): number {
  const modest =
    (device.deviceMemory !== undefined && device.deviceMemory <= 4) ||
    (device.hardwareConcurrency !== undefined &&
      device.hardwareConcurrency <= 4);
  if (modest) return LOW_DPR;
  return Math.min(MAX_DPR, Math.max(LOW_DPR, device.devicePixelRatio || 1));
}

/**
 * How many times a canvas may change sharpness before it settles low.
 * Down, up and down again is a device on the edge; holding low from then
 * on stops the picture from flickering between the two.
 */
export const MAX_SWINGS = 3;

/** A canvas's current pixel ratio and how often it has changed. */
export interface Sharpness {
  dpr: number;
  swings: number;
}

/**
 * The canvas's sharpness after the frame-rate monitor reports a trend.
 * Only a real change counts as a swing: the monitor also reports "faster"
 * on a smooth device that is already as sharp as it gets, and counting
 * those would drop every smooth device to plain pixels within seconds.
 *
 * @param current - The canvas's pixel ratio and swings so far.
 * @param trend - "incline" when frames have room to spare, "decline" when
 *   they're slow.
 * @param best - The sharpest this device draws (`startingDpr`).
 * @returns The new sharpness; the same object when nothing changes.
 */
export function nextSharpness(
  current: Sharpness,
  trend: "incline" | "decline",
  best: number,
): Sharpness {
  const target = trend === "incline" ? best : LOW_DPR;
  if (target === current.dpr) return current;
  if (trend === "incline" && current.swings >= MAX_SWINGS) return current;
  return { dpr: target, swings: current.swings + 1 };
}

/** `startingDpr` for this browser. Browser only. */
export function browserDpr(): number {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return startingDpr({
    devicePixelRatio: window.devicePixelRatio,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  });
}
