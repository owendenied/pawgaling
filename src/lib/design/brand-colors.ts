/**
 * The few brand colors needed where CSS can't reach: the web app manifest,
 * the browser's theme color, the generated app icons, the SVG pet's coat
 * math (src/components/avatar/parts/coat.ts) and the 3D pet's colours
 * (src/components/avatar/model-look.ts). Components use
 * the Tailwind tokens instead. A unit test keeps these equal to the
 * `--color-*` values in src/app/globals.css.
 */
export const BRAND_COLORS = {
  ink: "#2b2840",
  ube: "#7a4ff0",
  white: "#ffffff",
  mango: "#ffc21a",
  wall: "#f3e2cc",
  muzzle: "#fff1df",
  "sky-tint": "#ddf3ff",
  tongue: "#f07c7c",
} as const;
