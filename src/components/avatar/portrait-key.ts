import type { Species } from "@/lib/types/common";

import type { ModelLook } from "./model-look";

// Portraits are drawn at one of these widths, so a 120 px pet on a phone
// and a 116 px one on a laptop share a picture.
const SIZES = [96, 128, 192, 256, 384, 512];

/**
 * The width, in device pixels, to draw a portrait at.
 *
 * @param width - The avatar's width on screen, in CSS pixels.
 * @param pixelRatio - The screen's device pixel ratio (capped at 2).
 * @returns The smallest size bucket that's at least as wide, or the
 *   largest one.
 */
export function portraitSize(width: number, pixelRatio: number): number {
  const needed = Math.max(1, width) * Math.min(Math.max(pixelRatio, 1), 2);
  return SIZES.find((size) => size >= needed) ?? SIZES[SIZES.length - 1];
}

// FNV-1a, 32-bit: small and stable, enough to name a cached picture.
function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Names a portrait by everything that shows in it, so the same pet in the
 * same state is drawn once, and any change draws a new one.
 *
 * @param model - A fingerprint of the model file: a new export replaces
 *   every old portrait.
 * @returns A short, file-name-safe key.
 */
export function portraitKey(
  look: ModelLook,
  species: Species,
  size: number,
  model: string,
): string {
  const visible = [...look.visible].sort();
  const influences = Object.entries(look.influences)
    .filter(([, weight]) => weight !== 0)
    .sort(([a], [b]) => a.localeCompare(b));
  const shown = JSON.stringify([
    visible,
    influences,
    look.colors,
    look.pattern,
    look.markings,
    look.pose,
  ]);
  return `${species}-${size}-${model}-${fnv1a(shown)}`;
}
