import type { Sky } from "@/lib/format/time-of-day";

import { ROOM_MATERIAL_TOKENS, type Room } from "./room-contract";

/*
 * The 3D rooms' colours: every material's design token as a hex value,
 * and how the time of day changes the light and the sky. A unit test
 * keeps these hex values equal to the `--color-*` tokens in
 * src/app/globals.css, so the room is coloured by the design system.
 */

/** Hex values of the design tokens the rooms use. */
export const SCENE_COLORS = {
  white: "#ffffff",
  cloud: "#f7f5fb",
  ube: "#7a4ff0",
  "ube-tint": "#efe9ff",
  mango: "#ffc21a",
  "mango-tint": "#fff3cc",
  papaya: "#ff8a3d",
  "papaya-tint": "#ffe9d9",
  calamansi: "#58c322",
  "calamansi-tint": "#e3f8d4",
  sky: "#1eaef0",
  "sky-edge": "#1490cb",
  "sky-tint": "#ddf3ff",
  line: "#e5e1ee",
  wall: "#f3e2cc",
  "wall-light": "#f8e9d5",
  floor: "#e6c69d",
  planks: "#d6b183",
  wood: "#a8744a",
  "wood-dark": "#8e5f3c",
  leaf: "#5c8a4e",
  "leaf-dark": "#4f7b43",
  "leaf-light": "#7fb069",
  trunk: "#5a3b2a",
  rooftop: "#b9706a",
  "rooftop-night": "#2e2456",
  "tree-night": "#3d5e45",
  "tree-night-dark": "#33503b",
  sun: "#fff3cc",
  "sky-morning-1": "#cde8f6",
  "sky-morning-2": "#ddeff8",
  "sky-morning-3": "#edf6f4",
  "sky-morning-4": "#fff0c9",
  "sky-golden-1": "#ffe6a8",
  "sky-golden-2": "#ffcf8c",
  "sky-golden-3": "#f8ae8a",
  "sky-golden-4": "#e89a8e",
  "sky-night-1": "#34296f",
  "sky-night-2": "#41348a",
  "sky-night-3": "#5241a0",
  "sky-night-4": "#6650b4",
  banig: "#efc57e",
  "banig-shade": "#e2a06c",
  "banig-weave": "#b98ad9",
  "banig-rim": "#c47a4e",
  pot: "#d9825e",
  "pot-rim": "#c46f4e",
  "photo-sky": "#ffe3a3",
} as const;

export type SceneToken = keyof typeof SCENE_COLORS;

export interface RoomPalette {
  /** The key light's colour, at full strength. */
  light: string;
  /** Each material's colour, by material name. */
  colors: Record<string, string>;
}

// What changes with the time of day: the sky's bands, and at night the
// rooftops and the tree outside turn to their night tokens.
const SKY_TOKENS: Record<Sky, Partial<Record<string, SceneToken>>> = {
  morning: {},
  golden: {
    Sky1: "sky-golden-1",
    Sky2: "sky-golden-2",
    Sky3: "sky-golden-3",
    Sky4: "sky-golden-4",
  },
  night: {
    Sky1: "sky-night-1",
    Sky2: "sky-night-2",
    Sky3: "sky-night-3",
    Sky4: "sky-night-4",
    Rooftop: "rooftop-night",
    Leaf: "tree-night",
    Trunk: "tree-night-dark",
  },
};

/** Mixes two hex colours, `amount` of the way from `a` to `b`. */
function mix(a: string, b: string, amount: number): string {
  const channel = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

// The key light: white by day, warm at golden hour, a soft blue-violet at
// night, all from tokens.
const LIGHT: Record<Sky, string> = {
  morning: SCENE_COLORS.white,
  golden: SCENE_COLORS["papaya-tint"],
  night: mix(SCENE_COLORS.white, SCENE_COLORS["sky-night-3"], 0.5),
};

/**
 * A room's colours and light for the time of day in Manila.
 *
 * @param sky - The time of day (`skyAt`).
 * @returns The key light's colour and every material's colour.
 */
export function roomPalette(sky: Sky): RoomPalette {
  const colors: Record<string, string> = {};
  for (const [material, token] of Object.entries(ROOM_MATERIAL_TOKENS)) {
    const at = SKY_TOKENS[sky][material] ?? (token as SceneToken);
    colors[material] = SCENE_COLORS[at];
  }
  // The ceiling isn't lit (from above it would sit in the darkest band),
  // so it takes the light's colour itself and dims with the room.
  colors.Ceiling = multiply(colors.Ceiling, LIGHT[sky]);
  return { light: LIGHT[sky], colors };
}

/**
 * A room's two main colours under the time of day's light: its wall (or,
 * outdoors, its sky) above and its floor (or grass) below. A still band in
 * these colours stands in while the 3D room loads, so the room fades in
 * over its own colours rather than over an empty page.
 *
 * @param room - The room.
 * @param sky - The time of day (`skyAt`).
 * @returns CSS colours for the band's top and bottom.
 */
export function roomBackdrop(
  room: Room,
  sky: Sky,
): { top: string; bottom: string } {
  const { light, colors } = roomPalette(sky);
  if (room === "backyard") {
    // The sky is unlit, so it shows as it is.
    return {
      top: colors.Sky2,
      bottom: multiply(SCENE_COLORS["leaf-light"], light),
    };
  }
  return {
    top: multiply(SCENE_COLORS.wall, light),
    bottom: multiply(SCENE_COLORS.planks, light),
  };
}

/** Multiplies two hex colours, as a light colours a surface. */
function multiply(a: string, b: string): string {
  const channel = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round((channel(a, i) * channel(b, i)) / 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
