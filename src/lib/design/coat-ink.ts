/*
 * The pet's name on Today is set huge in a dark shade of the pet's own
 * coat, so the screen takes its colour from the pet. The shade is worked
 * out in OKLCH, where lightness and chroma can be moved without the hue
 * drifting, then checked against the paper it sits on.
 */

/** The warm paper Today's portrait stands on (`--color-paper`). */
export const PAPER = "#f6f1ea";
/** The app's ink (`--color-ink`), for coats with no colour to borrow. */
export const COAT_INK_FALLBACK = "#2b2840";
/** WCAG AA for normal text: the name must pass it even though it's huge. */
export const COAT_INK_CONTRAST = 4.5;

// Below this OKLCH chroma a coat reads as black, white or grey.
const GREY_CHROMA = 0.035;
// Darkest to lightest is searched from here down; the cap keeps the
// shade a warm brown rather than a loud colour.
const START_LIGHTNESS = 0.5;
const MIN_LIGHTNESS = 0.28;
const MAX_CHROMA = 0.1;

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return null;
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

const toLinear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (c: number) =>
  255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function toOklab([r, g, b]: Rgb): [number, number, number] {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLCH to sRGB channels (0–255), or null when it falls outside sRGB. */
function fromOklch(lightness: number, chroma: number, hue: number): Rgb | null {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  if (linear.some((c) => c < -1e-4 || c > 1 + 1e-4)) return null;
  const [r = 0, g = 0, bl = 0] = linear.map((c) =>
    Math.round(fromLinear(Math.min(1, Math.max(0, c)))),
  );
  return [r, g, bl];
}

const toHex = (rgb: Rgb) =>
  `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * The WCAG contrast ratio between two colours.
 *
 * @param first - A hex colour, e.g. "#8a5530".
 * @param second - Another hex colour.
 * @returns The ratio, from 1 to 21; 1 when either colour isn't a hex.
 */
export function contrastRatio(first: string, second: string): number {
  const a = parseHex(first);
  const b = parseHex(second);
  if (!a || !b) return 1;
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

/**
 * The colour Today sets the pet's name in: a dark shade of the pet's
 * coat, keeping its hue, at most a little colourful, and dark enough to
 * pass 4.5:1 on the paper. Black, white and grey coats (no hue to
 * borrow) and anything unreadable get the app's ink.
 *
 * @param coat - The pet's primary coat colour as a hex, from its traits.
 * @returns A hex colour for the name.
 */
export function coatInk(coat: string): string {
  const rgb = parseHex(coat);
  if (!rgb) return COAT_INK_FALLBACK;
  const [, a, b] = toOklab(rgb);
  const chroma = Math.hypot(a, b);
  if (chroma < GREY_CHROMA) return COAT_INK_FALLBACK;
  const hue = Math.atan2(b, a);

  for (
    let lightness = START_LIGHTNESS;
    lightness >= MIN_LIGHTNESS;
    lightness -= 0.02
  ) {
    // Pull the chroma in until the shade fits in sRGB at this lightness.
    for (let c = Math.min(chroma, MAX_CHROMA); c >= 0; c -= 0.005) {
      const shade = fromOklch(lightness, c, hue);
      if (!shade) continue;
      const hex = toHex(shade);
      if (contrastRatio(hex, PAPER) >= COAT_INK_CONTRAST) return hex;
      break;
    }
  }
  return COAT_INK_FALLBACK;
}
