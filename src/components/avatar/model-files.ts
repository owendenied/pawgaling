import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";

/*
 * The one place pet and room models are downloaded and read. The 3D pet,
 * the rooms, the portraits and the background preload all ask here, so
 * each model is fetched and decoded once per page, by one copy of the
 * loader code. The Meshopt decoder ships inside the bundle; there's no
 * Draco decoder, so nothing is ever fetched from a CDN.
 *
 * Browser only.
 */

/** A model as read from its file. */
export interface ModelFile {
  gltf: GLTF;
  /**
   * A short fingerprint of the file's bytes, which changes with every
   * export (portraits are cached under it). Worked out alongside the
   * model, so drawing never waits for it.
   */
  fingerprint: Promise<string>;
}

const files = new Map<string, Promise<ModelFile>>();
let loader: GLTFLoader | undefined;

async function fingerprintOf(bytes: ArrayBuffer): Promise<string> {
  try {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest).slice(0, 6)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    // Without crypto.subtle (an insecure origin), the size still changes
    // with almost every export.
    return `n${bytes.byteLength}`;
  }
}

/**
 * Reads a model, once per page: later calls for the same file get the
 * same promise. A failed read is forgotten, so it can be tried again.
 *
 * @param url - The model's path under public/, e.g. "/avatar/dog.glb".
 * @returns The parsed glTF and its file's fingerprint. Callers that
 *   change the scene must clone it first (`build` and `buildRoom` do).
 */
export function loadModelFile(url: string): Promise<ModelFile> {
  let file = files.get(url);
  if (!file) {
    file = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Model ${url}: ${response.status}`);
      const bytes = await response.arrayBuffer();
      loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const fingerprint = fingerprintOf(bytes);
      const gltf = await loader.parseAsync(bytes, "");
      return { gltf, fingerprint };
    })();
    file.catch(() => files.delete(url));
    files.set(url, file);
  }
  return file;
}
