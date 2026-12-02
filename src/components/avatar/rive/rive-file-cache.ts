import { EventType, RiveFile, RuntimeLoader } from "@rive-app/react-webgl2";

import { rememberSceneVersion } from "./still-store";

// Serve the runtime's WASM from our own origin, not the default CDN: one
// less third-party request, and it always matches the installed runtime.
// Set here because every scene, live or still, loads through this file.
RuntimeLoader.setWasmUrl(
  new URL("@rive-app/webgl2/rive.wasm", import.meta.url).href,
);

const files = new Map<string, Promise<RiveFile>>();

/**
 * One parsed copy of each `.riv` scene for the whole visit, shared by every
 * Rive pet and still. Parsing the dog scene blocks the main thread for over
 * a second, and each pet used to parse it again when it mounted: the
 * symptom check's waiting step froze for that long just before showing the
 * result. Now only the first pet pays; later pets (another page, the
 * waiting step) reuse it.
 *
 * The file is fetched here rather than by the runtime so its version (the
 * ETag) is known: stills drawn from an older file are then never shown as
 * the current one (see `still-store.ts`).
 *
 * The cache keeps one reference of its own (`getInstance()`). A Rive
 * instance gives its reference back when it unmounts, and a file whose
 * count reaches zero is destroyed, so without this the file would die with
 * the first pet that used it. The files stay loaded for the visit, which is
 * the point: the pet is on most screens.
 *
 * @param src - The scene's URL, e.g. `/rive/dog.riv`.
 * @returns The loaded file. A failed load isn't kept, so a later pet can
 *   try again.
 */
export function loadRiveFile(src: string): Promise<RiveFile> {
  const cached = files.get(src);
  if (cached) return cached;

  const loading = fetchScene(src).then(
    (buffer) =>
      new Promise<RiveFile>((resolve, reject) => {
        const file = new RiveFile({ buffer });
        file.on(EventType.Load, () => {
          file.getInstance();
          resolve(file);
        });
        file.on(EventType.LoadError, () =>
          reject(new Error(`Couldn't load ${src}`)),
        );
        file.init().catch(reject);
      }),
  );
  loading.catch(() => files.delete(src));
  files.set(src, loading);
  return loading;
}

async function fetchScene(src: string): Promise<ArrayBuffer> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`Couldn't load ${src}`);
  const buffer = await response.arrayBuffer();
  rememberSceneVersion(
    src,
    response.headers.get("etag") ?? String(buffer.byteLength),
  );
  return buffer;
}

/** Empties the cache. Tests only: the app keeps files for the visit. */
export function clearRiveFiles(): void {
  files.clear();
}
