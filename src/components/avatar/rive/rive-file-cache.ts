import { EventType, RiveFile } from "@rive-app/react-webgl2";

const files = new Map<string, Promise<RiveFile>>();

/**
 * One parsed copy of each `.riv` scene for the whole visit, shared by every
 * Rive pet. Parsing the dog scene blocks the main thread for over a second,
 * and each pet used to parse it again when it mounted: the symptom check's
 * waiting step froze for that long just before showing the result. Now only
 * the first pet pays; later pets (another page, the waiting step) reuse it.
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

  const loading = new Promise<RiveFile>((resolve, reject) => {
    const file = new RiveFile({ src });
    file.on(EventType.Load, () => {
      file.getInstance();
      resolve(file);
    });
    file.on(EventType.LoadError, () =>
      reject(new Error(`Couldn't load ${src}`)),
    );
    file.init().catch(reject);
  });
  loading.catch(() => files.delete(src));
  files.set(src, loading);
  return loading;
}

/** Empties the cache. Tests only: the app keeps files for the visit. */
export function clearRiveFiles(): void {
  files.clear();
}
