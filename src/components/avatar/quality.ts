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

/** `startingDpr` for this browser. Browser only. */
export function browserDpr(): number {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return startingDpr({
    devicePixelRatio: window.devicePixelRatio,
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  });
}
