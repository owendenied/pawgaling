import type { MotionStyle } from "motion/react";

/**
 * Style that rotates or scales an animated SVG part around a point given in
 * the drawing's own units (the numbers its paths use).
 *
 * Two Motion defaults get in the way of a plain `transformOrigin`:
 * - Motion writes its own `transform-origin` on SVG elements and only
 *   reads `originX` / `originY` for it; a `transformOrigin` string in
 *   `style` is overwritten with `50% 50%`, so the part turns around its
 *   own centre.
 * - It sets `transform-box: fill-box`, which measures lengths from the
 *   part's bounding-box corner. `view-box` measures them from the
 *   drawing's origin, so the point stays put whatever else (a dressing, a
 *   longer tail) the part holds.
 *
 * @param x - Pivot x, in the SVG's user units.
 * @param y - Pivot y, in the SVG's user units.
 * @returns A `style` object for a `motion` SVG element.
 */
export function pivot(x: number, y: number): MotionStyle {
  return { transformBox: "view-box", originX: `${x}px`, originY: `${y}px` };
}
