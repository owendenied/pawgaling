/**
 * The few brand colors needed where CSS can't reach: the web app manifest,
 * the browser's theme color and the generated app icons. Components use
 * the Tailwind tokens instead. A unit test keeps these equal to the
 * `--color-*` values in src/app/globals.css.
 */
export const BRAND_COLORS = {
  ube: "#6b4fcb",
  white: "#ffffff",
  mango: "#ffc23d",
  wall: "#f3e2cc",
} as const;
