/**
 * The few brand colors needed where CSS can't reach: the web app manifest,
 * the browser's theme color, the generated app icons and the SVG pet's coat
 * math (src/components/avatar/parts/coat.ts). Components use
 * the Tailwind tokens instead. A unit test keeps these equal to the
 * `--color-*` values in src/app/globals.css.
 */
export const BRAND_COLORS = {
  ink: "#2b2840",
  ube: "#6b4fcb",
  white: "#ffffff",
  mango: "#ffc23d",
  wall: "#f3e2cc",
} as const;
