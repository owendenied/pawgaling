import type { RivePetConfig, RivePetValues } from "./pet-view-model";
import { PET_SCENE } from "./room-pointer";
import { artboardInFrame } from "./scene-frame";

/**
 * Still pictures of the Rive pets, so a pet looks the same everywhere and
 * never waits on the drawn (SVG) pet:
 * - a big pet shows its still in the canvas's place until the live scene
 *   has drawn, then the canvas takes over on the same picture;
 * - small pets (faces, cards) and calm or reduced-motion screens show the
 *   still itself.
 *
 * A still is keyed by everything that changes the picture: the scene file
 * (its URL and version) and the pet's view model values. Stills live in
 * memory for the visit and in IndexedDB on the device, so later visits
 * show them at once. Nothing here loads the Rive runtime: rendering is
 * imported only when a still is missing.
 */

/** A pet's still, as object URLs, or `null` while there is none. */
export interface PetStill {
  /** The whole scene, framed as the live canvas frames it. */
  scene: string | null;
  /** Head and shoulders, square, for round portraits. */
  face: string | null;
  /** Drawing failed (no WebGL2, no network): the drawn pet stands in. */
  failed: boolean;
}

export const NO_STILL: PetStill = Object.freeze({
  scene: null,
  face: null,
  failed: false,
});
const FAILED: PetStill = Object.freeze({
  scene: null,
  face: null,
  failed: true,
});

/** Longest wait for an idle moment before drawing a still anyway. */
const IDLE_TIMEOUT_MS = 2000;
/** Without idle callbacks (Safari), a short pause instead. */
const IDLE_FALLBACK_MS = 300;

const stills = new Map<string, PetStill>();
const busy = new Set<string>();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/**
 * Subscribes to new stills and scene versions (`useSyncExternalStore`).
 *
 * @param listener - Called after any change.
 * @returns The unsubscribe function.
 */
export function subscribeStills(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// --- Scene versions ------------------------------------------------------

const VERSION_KEY = "pawgaling-rive-version:";
const versions = new Map<string, string>();

/**
 * The last known version of a scene file (its ETag), so stills drawn from
 * an older file are never mistaken for the current one.
 *
 * @param src - The scene's URL.
 * @returns The version, or "0" before the file has ever loaded here.
 */
export function sceneVersion(src: string): string {
  const known = versions.get(src);
  if (known) return known;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(VERSION_KEY + src);
  } catch {
    // Storage can be blocked; the version is then learnt on each visit.
  }
  const version = stored ?? "0";
  versions.set(src, version);
  return version;
}

/**
 * Records the version of a scene file as it loads. A new version changes
 * every still's key, so pets get fresh stills from the new file.
 *
 * @param src - The scene's URL.
 * @param version - Its ETag, or its size when there is none.
 */
export function rememberSceneVersion(src: string, version: string): void {
  if (sceneVersion(src) === version) return;
  versions.set(src, version);
  try {
    localStorage.setItem(VERSION_KEY + src, version);
  } catch {
    // See sceneVersion.
  }
  notify();
}

// --- Stills --------------------------------------------------------------

/**
 * The key for one pet's still: the scene, its version, and the values.
 *
 * @param config - The species' scene.
 * @param values - The pet's view model values.
 * @returns A string key.
 */
export function stillKey(config: RivePetConfig, values: RivePetValues): string {
  return `${config.src}@${sceneVersion(config.src)}:${JSON.stringify(values)}`;
}

/**
 * The still for a pet, if this visit has it in memory. Stable between
 * changes, as `useSyncExternalStore` needs.
 *
 * @param config - The species' scene.
 * @param values - The pet's view model values.
 * @returns The still, `NO_STILL`, or a failed still.
 */
export function peekStill(
  config: RivePetConfig,
  values: RivePetValues,
): PetStill {
  return stills.get(stillKey(config, values)) ?? NO_STILL;
}

/**
 * Makes sure a pet's still is on its way: from the device if it was drawn
 * before, otherwise drawn now with the Rive scene. Subscribers hear when
 * it arrives, or when it can't be drawn.
 *
 * @param config - The species' scene.
 * @param values - The pet's view model values.
 * @param draw - False to only look on the device: a live pet shows a saved
 *   still while its scene loads, but drawing one would only slow it down.
 */
export function requestStill(
  config: RivePetConfig,
  values: RivePetValues,
  draw = true,
): void {
  const key = stillKey(config, values);
  if (stills.has(key) || busy.has(key)) return;
  busy.add(key);
  void (async () => {
    try {
      const saved = await readRecord(key);
      if (saved) {
        show(key, saved.scene, saved.face);
        return;
      }
      if (!draw) return;
      // Drawing parses the scene, which blocks the page for up to a
      // second the first time: let the page settle and answer taps first.
      await idle();
      const { renderSceneStill } = await import("./still-renderer");
      await keep(config, values, await renderSceneStill(config, values));
    } catch {
      stills.set(key, FAILED);
      notify();
    } finally {
      busy.delete(key);
    }
  })();
}

/** Waits for a quiet moment, or at most `IDLE_TIMEOUT_MS`. */
function idle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(() => resolve(), { timeout: IDLE_TIMEOUT_MS });
    } else {
      // Safari has no idle callback.
      setTimeout(resolve, IDLE_FALLBACK_MS);
    }
  });
}

/**
 * Keeps a live pet's first frame as its still, so the next visit can show
 * it before the scene is ready. Skipped when the still already exists.
 *
 * @param config - The species' scene.
 * @param values - The values the frame was drawn with.
 * @param canvas - The live pet's canvas (a 2D canvas fed by Rive).
 */
export async function keepLiveStill(
  config: RivePetConfig,
  values: RivePetValues,
  canvas: HTMLCanvasElement,
): Promise<void> {
  const key = stillKey(config, values);
  if (stills.get(key)?.scene || busy.has(key)) return;
  busy.add(key);
  try {
    await keep(config, values, await canvasBlob(canvas, "image/webp"));
  } catch {
    // Without it the pet fades in next time instead; nothing breaks.
  } finally {
    busy.delete(key);
  }
}

async function keep(
  config: RivePetConfig,
  values: RivePetValues,
  scene: Blob,
): Promise<void> {
  const face = await cropFace(scene);
  // The scene may have loaded a new version while this was drawn.
  const key = stillKey(config, values);
  show(key, scene, face);
  void writeRecord(key, { scene, face, savedAt: Date.now() });
}

function show(key: string, scene: Blob, face: Blob) {
  stills.set(key, {
    scene: URL.createObjectURL(scene),
    face: URL.createObjectURL(face),
    failed: false,
  });
  notify();
}

/** Forgets stills in memory. Tests only. */
export function clearStills(): void {
  stills.clear();
  busy.clear();
  versions.clear();
}

// --- The face crop -------------------------------------------------------

/** A portrait's size in pixels: sharp at 64 CSS pixels on a 3× screen. */
const FACE_SIZE = 256;
/**
 * Where to look for the head, in artboard units: from a little behind the
 * pet's home spot to well in front of it. The pet rests there facing
 * right, so its tail (which can rise as high as the head) stays left of
 * this band whatever its pose.
 */
const HEAD_BAND = [
  PET_SCENE.stageLeft + PET_SCENE.homeX - 280,
  PET_SCENE.stageLeft + PET_SCENE.homeX + 720,
] as const;
/** The head and ears fill about this top share of the pet's height. */
const HEAD_SHARE = 0.3;
/** A portrait's side, as a share of the pet's height. */
const FACE_SHARE = 0.74;

/**
 * Crops a scene still to the pet's head and shoulders. Builds, figures,
 * ears and sitting move the head, so it is found in the picture itself:
 * the pet's height from its top to its feet sets the portrait's size, and
 * the middle of what's drawn near the top (inside the head band) sets
 * where it is centred.
 */
async function cropFace(scene: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(scene);
  const { width, height } = bitmap;
  const full = document.createElement("canvas");
  full.width = width;
  full.height = height;
  const context = full.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  const at = artboardInFrame(width, height);
  const toX = (unit: number) => at.left + unit * at.scale;
  const left = Math.max(0, Math.round(toX(HEAD_BAND[0])));
  const right = Math.min(width, Math.round(toX(HEAD_BAND[1])));
  const span = right - left;
  const pixels = context.getImageData(left, 0, span, height).data;
  const drawn = (x: number, y: number) => pixels[(y * span + x) * 4 + 3] > 96;

  let top = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < span; x += 2) {
      if (drawn(x, y)) {
        if (top < 0) top = y;
        bottom = y;
        break;
      }
    }
  }
  if (top < 0) throw new Error("No pet in the still");

  const petHeight = bottom - top;
  let sum = 0;
  let count = 0;
  for (let y = top; y < top + petHeight * HEAD_SHARE; y += 2) {
    for (let x = 0; x < span; x += 2) {
      if (drawn(x, y)) {
        sum += x;
        count += 1;
      }
    }
  }
  const centre = left + sum / Math.max(1, count);
  const side = petHeight * FACE_SHARE;

  const face = document.createElement("canvas");
  face.width = FACE_SIZE;
  face.height = FACE_SIZE;
  face
    .getContext("2d")
    ?.drawImage(
      full,
      centre - side / 2,
      top - side * 0.07,
      side,
      side,
      0,
      0,
      FACE_SIZE,
      FACE_SIZE,
    );
  return canvasBlob(face, "image/webp");
}

function canvasBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Empty canvas"))),
      type,
      0.92,
    ),
  );
}

// --- IndexedDB -----------------------------------------------------------

interface StillRecord {
  scene: Blob;
  face: Blob;
  savedAt: number;
}

const DB_NAME = "pawgaling-pet-stills";
const STORE = "stills";
/** Enough for every pet's moods and faces; older stills make room. */
const MAX_RECORDS = 80;

let database: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  database ??= new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result
          .createObjectStore(STORE)
          .createIndex("savedAt", "savedAt");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return database;
}

async function readRecord(key: string): Promise<StillRecord | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const request = db.transaction(STORE).objectStore(STORE).get(key);
      request.onsuccess = () => {
        const record = request.result as StillRecord | undefined;
        resolve(record?.scene && record.face ? record : null);
      };
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeRecord(key: string, record: StillRecord): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  try {
    const transaction = db.transaction(STORE, "readwrite");
    const store = transaction.objectStore(STORE);
    store.put(record, key);
    const count = store.count();
    count.onsuccess = () => {
      let extra = count.result - MAX_RECORDS;
      if (extra <= 0) return;
      // Oldest first.
      const cursor = store.index("savedAt").openCursor();
      cursor.onsuccess = () => {
        const current = cursor.result;
        if (!current || extra <= 0) return;
        current.delete();
        extra -= 1;
        current.continue();
      };
    };
  } catch {
    // A full or blocked store only means drawing the still again.
  }
}
