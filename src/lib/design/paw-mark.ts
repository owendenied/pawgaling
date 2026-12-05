import { BRAND_COLORS } from "./brand-colors";

/**
 * The w-paw: the "w" of the wordmark drawn as a thick rounded w with four
 * toe beans above it. Both the inline `<PawMark>` and the generated app
 * icons draw from this one description, so they can't drift apart.
 */
export const PAW_MARK = {
  viewBox: "0 0 110 100",
  /** The w itself: one stroke with round caps and joins. */
  stroke: { points: "14,46 33,90 55,56 77,90 96,46", width: 17 },
  /** The four toe beans, left to right, tilted outwards. */
  beans: [
    { cx: 18, cy: 21, rx: 7, ry: 9, rotate: -25 },
    { cx: 42, cy: 11, rx: 7.5, ry: 9.5, rotate: -8 },
    { cx: 68, cy: 11, rx: 7.5, ry: 9.5, rotate: 8 },
    { cx: 92, cy: 21, rx: 7, ry: 9, rotate: 25 },
  ],
} as const;

/** The mark's shapes as SVG markup, in mark units, filled with `color`. */
function glyphMarkup(color: string): string {
  const { stroke, beans } = PAW_MARK;
  const w = `<polyline points="${stroke.points}" fill="none" stroke="${color}" stroke-width="${stroke.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const toes = beans
    .map(
      ({ cx, cy, rx, ry, rotate }) =>
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rotate} ${cx} ${cy})" fill="${color}"/>`,
    )
    .join("");
  return w + toes;
}

/**
 * Places the glyph on the app icon's 512 canvas: 310 wide, centred, and
 * inside the circle Android keeps when it masks an icon (80% of the
 * width). The vet summary PDF draws its icon with the same transform.
 */
export const ICON_GLYPH_TRANSFORM = "translate(101 116) scale(2.82)";

/**
 * The app icon as an SVG document: the white w-paw on ube.
 *
 * @param shape - "rounded" for browser tabs and installed icons (corner
 *   radius 25%); "square" for platforms that cut their own shape, such as
 *   iOS and Android's maskable icons.
 * @returns The SVG markup, 512 × 512.
 */
export function appIconSvg(shape: "rounded" | "square"): string {
  const radius = shape === "rounded" ? 128 : 0;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">`,
    `<rect width="512" height="512" rx="${radius}" fill="${BRAND_COLORS.ube}"/>`,
    `<g transform="${ICON_GLYPH_TRANSFORM}">${glyphMarkup(BRAND_COLORS.white)}</g>`,
    `</svg>`,
  ].join("");
}
