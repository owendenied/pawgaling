import type { BodyRegion } from "@/lib/types/body-regions";

/*
 * The 3D exam's zoom: a crop of the full picture, like zooming into a
 * photo. Kept free of three.js so the maths is tested on its own; the
 * renderer turns a view into the camera's view offset.
 */

/** How close the owner has zoomed and where the picture is centred. */
export interface ExamView {
  /** 1 shows the whole pet; up to MAX_ZOOM. */
  zoom: number;
  /** The centre of what shows, as a share of the full picture (0–1). */
  x: number;
  y: number;
}

export const FULL_VIEW: ExamView = { zoom: 1, x: 0.5, y: 0.5 };
export const MAX_ZOOM = 3;
/** Each press of a zoom button. */
export const ZOOM_STEP = 1.5;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/**
 * Keeps a view inside the picture: the zoom within 1–MAX_ZOOM, and the
 * centre where the crop doesn't run off an edge.
 */
export function clampView(view: ExamView): ExamView {
  const zoom = clamp(view.zoom, 1, MAX_ZOOM);
  const half = 0.5 / zoom;
  return {
    zoom,
    x: clamp(view.x, half, 1 - half),
    y: clamp(view.y, half, 1 - half),
  };
}

/**
 * Zooms by a factor, keeping one point of the picture still under the
 * finger or cursor (a pinch, the mouse wheel) or the middle (a button).
 *
 * @param at - The point to hold still, as a share of what shows (0–1).
 */
export function zoomAt(
  view: ExamView,
  factor: number,
  at: { x: number; y: number } = { x: 0.5, y: 0.5 },
): ExamView {
  const zoom = clamp(view.zoom * factor, 1, MAX_ZOOM);
  // The point under `at` in the full picture, before and after.
  const x = view.x + (at.x - 0.5) / view.zoom;
  const y = view.y + (at.y - 0.5) / view.zoom;
  return clampView({
    zoom,
    x: x - (at.x - 0.5) / zoom,
    y: y - (at.y - 0.5) / zoom,
  });
}

/**
 * Moves the picture with a drag.
 *
 * @param dx - How far the finger moved, as a share of what shows.
 */
export function panBy(view: ExamView, dx: number, dy: number): ExamView {
  return clampView({
    zoom: view.zoom,
    x: view.x - dx / view.zoom,
    y: view.y - dy / view.zoom,
  });
}

/**
 * The crop in pixels of a picture `width` × `height`, for the camera's
 * view offset; null when the whole pet shows.
 */
export function viewCrop(
  view: ExamView,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } | null {
  if (view.zoom <= 1.0001) return null;
  const { zoom, x, y } = clampView(view);
  return {
    x: (x - 0.5 / zoom) * width,
    y: (y - 0.5 / zoom) * height,
    width: width / zoom,
    height: height / zoom,
  };
}

/*
 * The exam's turn: which way the pet faces so a picked region shows. The
 * pet faces the owner at 0; a quarter turn either way shows a side, and a
 * half turn its back. The pet's left side shows at -π/2.
 */
const REGION_TURNS: Record<BodyRegion, number> = {
  head: 0,
  eyes: 0,
  ears: 0,
  mouth: 0,
  chest: 0,
  belly: -Math.PI / 2,
  back: -Math.PI / 2,
  front_left_leg: -Math.PI / 4,
  front_right_leg: Math.PI / 4,
  back_left_leg: (-3 * Math.PI) / 4,
  back_right_leg: (3 * Math.PI) / 4,
  tail: Math.PI,
};

/**
 * The turn that shows a body region best, so its highlight is never
 * hidden behind the body.
 *
 * @param region - A region from the "Where does it hurt?" list.
 * @returns The turn in radians (0 faces the owner).
 */
export function regionTurn(region: BodyRegion): number {
  return REGION_TURNS[region];
}

/**
 * The equivalent of `target` closest to `current`, so a turn goes the
 * short way round however far the owner has spun the pet.
 *
 * @param current - The pet's turn now, in radians (any number of turns).
 * @param target - The turn wanted, in radians.
 * @returns `target` plus whole turns, within half a turn of `current`.
 */
export function nearestTurn(current: number, target: number): number {
  const full = Math.PI * 2;
  return target + Math.round((current - target) / full) * full;
}
