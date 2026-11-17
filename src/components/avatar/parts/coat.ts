import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { AVATAR_PATTERNS, type AvatarTraits } from "@/lib/types/pet";

/** A color as channels, each 0–255. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/*
 * Coat color math for the SVG pet. The coat is the owner's data (a hex
 * color from the photo), so the art can't pick tokens for it: it checks
 * how the coat reads against the ink features and the room's wall, and
 * mixes paler or darker versions of it.
 */

/** A #rrggbb color as channels 0–255, or null if it isn't one. */
export function parseHex(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const value = Number.parseInt(match[1], 16);
  return { r: value >> 16, g: (value >> 8) & 0xff, b: value & 0xff };
}

function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Mixes `amount` (0–1) of `toward` into `from`, e.g. a coat 30% of the way
 * to white. Returns `from` unchanged if either color can't be read.
 */
export function mixHex(from: string, toward: string, amount: number): string {
  const a = parseHex(from);
  const b = parseHex(toward);
  if (!a || !b) return from;
  const t = Math.min(1, Math.max(0, amount));
  const mix = (x: number, y: number) => Math.round(x + (y - x) * t);
  return toHex({ r: mix(a.r, b.r), g: mix(a.g, b.g), b: mix(a.b, b.b) });
}

/** WCAG relative luminance, 0 (black) to 1 (white); null if unreadable. */
export function relativeLuminance(hex: string): number | null {
  const color = parseHex(hex);
  if (!color) return null;
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * linear(color.r) +
    0.7152 * linear(color.g) +
    0.0722 * linear(color.b)
  );
}

/** WCAG contrast ratio between two colors (1–21); null if unreadable. */
export function contrastRatio(a: string, b: string): number | null {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * How a coat reads in the room:
 * - "dark": the ink eyes, brows and whiskers would sit under 2:1 on it
 *   (black and dark brown coats), so the face needs light rims and strokes
 * - "light": it nearly matches the wall, under 1.3:1 (white and cream
 *   coats), so the shading works harder and the muzzle turns pure white
 * - "mid": everything else, drawn as designed
 * A coat that can't be read counts as "mid".
 */
export type CoatTone = "dark" | "mid" | "light";

export function coatTone(hex: string): CoatTone {
  const onInk = contrastRatio(hex, BRAND_COLORS.ink);
  const onWall = contrastRatio(hex, BRAND_COLORS.wall);
  if (onInk === null || onWall === null) return "mid";
  if (onInk < 2) return "dark";
  if (onWall < 1.3) return "light";
  return "mid";
}

export function coatPalette(traits: AvatarTraits, health: number) {
  const { coatPrimary, coatSecondary, coatTertiary, pattern } = traits;
  const paleness = ((100 - health) / 100) * 0.35;
  const fade = (color: string) => mixHex(color, BRAND_COLORS.white, paleness);
  const fallbackAccent =
    pattern === AVATAR_PATTERNS.calico
      ? "#B87548"
      : pattern === AVATAR_PATTERNS.custom
        ? BRAND_COLORS.mango
        : mixHex(coatSecondary, BRAND_COLORS.ink, 0.38);
  const primary = fade(coatPrimary);
  const secondary = fade(coatSecondary);
  const tone = coatTone(primary);
  return {
    primary,
    secondary,
    accent: fade(coatTertiary ?? fallbackAccent),
    accessory: coatTertiary ?? BRAND_COLORS.ube,
    tone,
    tail: tone === "light" ? mixHex(primary, BRAND_COLORS.ink, 0.1) : primary,
  };
}
