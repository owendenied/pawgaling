/*
 * The 3D room contract: every name a room's GLB file must contain, and the
 * budgets it must stay within. The Blender export checks against it, a
 * unit test checks every committed room against it, and the room renderer
 * reads the same names. docs/design-system.md#3d-rooms explains each part.
 */

/**
 * Home's living room, Check's clinic corner, Journal's scrapbook nook,
 * Records' entryway (the drawer by the door) and the backyard, where a
 * finished recovery is celebrated (Galing!).
 */
export const ROOMS = [
  "living-room",
  "clinic-corner",
  "scrapbook-nook",
  "entryway",
  "backyard",
] as const;
export type Room = (typeof ROOMS)[number];

/** Where each room's model is served from, under public/. */
export const ROOM_FILES: Record<Room, string> = {
  "living-room": "/rooms/living-room.glb",
  "clinic-corner": "/rooms/clinic-corner.glb",
  "scrapbook-nook": "/rooms/scrapbook-nook.glb",
  entryway: "/rooms/entryway.glb",
  backyard: "/rooms/backyard.glb",
};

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

/**
 * Keepsakes in the living room, hidden until earned (see
 * src/lib/recovery/keepsakes.ts): a medal on the wall, a star and a cup on
 * the shelf.
 */
export const KEEPSAKE_NODES = [
  "Keepsake_medal",
  "Keepsake_star",
  "Keepsake_cup",
] as const;

/** Each room's shell and furniture. */
export const ROOM_PARTS: Record<Room, readonly string[]> = {
  "living-room": [
    "Floor",
    "Walls",
    "Window",
    "Sky",
    "Mat",
    "Bed",
    "Shelf",
    "Frame",
    "Fan_blades",
    FRAME_PHOTO,
    ...TAP_NODES,
    ...KEEPSAKE_NODES,
  ],
  "clinic-corner": [
    "Walls",
    "ExamMat",
    "Scale",
    "Shelf",
    "Pegboard",
    "Clipboard",
    "Stool",
    "Plant",
  ],
  "scrapbook-nook": [
    "Walls",
    "Rug",
    "Cushion",
    "Corkboard",
    "Lights",
    "Desk",
    "Bookshelf",
  ],
  entryway: ["Walls", "Door", "Hooks", "Calendar", "Aparador"],
  backyard: ["Sky", "Ground", "Fence", "Tree", "Bunting", "DogHouse", "Garden"],
};

/**
 * Where the pet goes in each room: empties at floor (or mat) level,
 * facing where the pet faces. Every room has `Spot_stand`.
 */
export const ROOM_SPOTS: Record<Room, readonly string[]> = {
  "living-room": ["Spot_stand", "Spot_sit", "Spot_lie"],
  "clinic-corner": ["Spot_stand"],
  "scrapbook-nook": ["Spot_stand", "Spot_sit", "Spot_lie"],
  entryway: ["Spot_stand", "Spot_sit"],
  backyard: ["Spot_stand"],
};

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
  SkyTint: "sky-tint",
  Cloud: "cloud",
  UbeTint: "ube-tint",
  Line: "line",
  Sky: "sky",
  MangoTint: "mango-tint",
  PapayaTint: "papaya-tint",
  CalamansiTint: "calamansi-tint",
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
export function requiredRoomNodes(room: Room): string[] {
  return [...ROOM_PARTS[room], ...ROOM_SPOTS[room], ...CAMERAS];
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
