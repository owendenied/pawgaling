/** A colour as hue (0–360), saturation and lightness (0–1). */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Whether a string is a 6-digit hex colour, like `#C68642`. */
export function isHex(value: string): boolean {
  return HEX.test(value);
}

/**
 * A 6-digit hex colour as hue, saturation and lightness.
 *
 * @param hex - e.g. `#C68642`.
 * @returns The colour in HSL; a grey has hue 0 and saturation 0.
 */
export function hexToHsl(hex: string): Hsl {
  const [r, g, b] = [1, 3, 5].map(
    (at) => parseInt(hex.slice(at, at + 2), 16) / 255,
  );
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h =
    max === r
      ? ((g - b) / d + (g < b ? 6 : 0)) * 60
      : max === g
        ? ((b - r) / d + 2) * 60
        : ((r - g) / d + 4) * 60;
  return { h, s, l };
}

/**
 * Hue, saturation and lightness as a 6-digit hex colour (upper case, as
 * the trait data stores colours).
 */
export function hslToHex({ h, s, l }: Hsl): string {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`.toUpperCase();
}

/** The WCAG relative luminance of a 6-digit hex colour, 0 to 1. */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
