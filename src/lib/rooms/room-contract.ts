/*
 * The 3D room contract: every name a room's GLB file must contain, and the
 * budgets it must stay within. The Blender export checks against it, a
 * unit test checks every committed room against it, and the room renderer
 * reads the same names. docs/design-system.md#3d-rooms explains each part.
 */

export const ROOMS = ["living-room"] as const;
export type Room = (typeof ROOMS)[number];

/** Where each room's model is served from, under public/. */
export const ROOM_FILES: Record<Room, string> = {
  "living-room": "/rooms/living-room.glb",
};

/** The room's shell and furniture. */
export const ROOM_NODES = [
  "Floor",
  "Walls",
  "Window",
  "Sky",
  "Mat",
  "Bed",
  "Shelf",
  "Frame",
  "Fan_blades",
] as const;

/**
 * The plane in the wall frame that shows the newest journal photo (a
 * texture), with texture coordinates for it.
 */
export const FRAME_PHOTO = "Frame_photo";

/**
 * Furniture an owner can tap: the drawer opens Records, the scrapbook the
 * Journal, the first-aid box a Check. The nav stays the accessible way.
 */
export const TAP_NODES = ["Tap_records", "Tap_journal", "Tap_check"] as const;

/** Where the pet goes: empties at floor level, facing where the pet faces. */
export const SPOTS = ["Spot_stand", "Spot_sit", "Spot_lie"] as const;

/** The framing for each layout. */
export const CAMERAS = ["Cam_phone", "Cam_desktop"] as const;

/**
 * Every material is named after the design token that colours it
 * (`--color-<token>` in src/app/globals.css), so the app colours the room
 * from the design system. The sky's materials are recoloured for the time
 * of day (src/lib/rooms/palettes.ts); these are their day tokens.
 */
export const ROOM_MATERIAL_TOKENS: Record<string, string> = {
  Wall: "wall",
  WallLight: "wall-light",
  Ceiling: "wall-light",
  Floor: "floor",
  Planks: "planks",
  Wood: "wood",
  WoodDark: "wood-dark",
  Leaf: "leaf",
  LeafDark: "leaf-dark",
  LeafLight: "leaf-light",
  Trunk: "trunk",
  Rooftop: "rooftop",
  Sun: "sun",
  Sky1: "sky-morning-1",
  Sky2: "sky-morning-2",
  Sky3: "sky-morning-3",
  Sky4: "sky-morning-4",
  Banig: "banig",
  BanigShade: "banig-shade",
  BanigWeave: "banig-weave",
  BanigRim: "banig-rim",
  Pot: "pot",
  PotRim: "pot-rim",
  Cushion: "ube-tint",
  CushionRim: "banig-weave",
  Ball: "mango",
  Bone: "cloud",
  Fan: "sky",
  FanDark: "sky-edge",
  Paper: "white",
  Photo: "photo-sky",
  Kit: "cloud",
  Cross: "ube",
  Book: "papaya",
  BookPages: "mango-tint",
  Mango: "mango",
  Calamansi: "calamansi",
};

/**
 * Materials the room's light doesn't touch: the sky behind the window
 * shows its colours as they are, and the ceiling (lit from above, it would
 * sit in the darkest band) shows its token.
 */
export const UNLIT_MATERIALS = [
  "Sky1",
  "Sky2",
  "Sky3",
  "Sky4",
  "Sun",
  "Ceiling",
] as const;

/** Every node name a room must contain. */
export function requiredRoomNodes(): string[] {
  return [...ROOM_NODES, FRAME_PHOTO, ...TAP_NODES, ...SPOTS, ...CAMERAS];
}

/**
 * Budgets: with a pet (up to 13,000 triangles) the scene stays near the
 * phase 0 phone test's load.
 */
export const ROOM_BUDGET = {
  triangles: 10_000,
  /** The compressed file. */
  bytes: 1024 * 1024,
} as const;
