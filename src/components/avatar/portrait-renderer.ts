import * as THREE from "three";

import { MODEL_FILES } from "@/lib/avatar/model-contract";
import type { Species } from "@/lib/types/common";

import { loadModelFile } from "./model-files";
import type { ModelLook } from "./model-look";
import { apply, build, showMouth, STAGE, TURN, type Built } from "./pet-model";
import { portraitKey } from "./portrait-key";
import { blobShadowTexture } from "./toon";

/*
 * Still pictures of the 3D pet for the small avatars, so they match the
 * main pet without a live 3D canvas each (phones only allow a few). One
 * hidden renderer draws them one at a time and lets its graphics context
 * go after a few idle seconds. Pictures are kept in memory for the page
 * and in the browser's Cache Storage between visits, named by everything
 * that shows plus a fingerprint of the model file.
 *
 * Browser only: loaded with import() by usePortrait.
 */

const CACHE = "pawgaling-portraits-v1";
const KEEP = 60;
const IDLE_MS = 8000;

interface Model {
  built: Built;
  mixer: THREE.AnimationMixer;
  fingerprint: string;
}

const models = new Map<Species, Promise<Model>>();
const urls = new Map<string, string>();
let queue: Promise<unknown> = Promise.resolve();
let renderer: THREE.WebGLRenderer | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;

function loadModel(species: Species): Promise<Model> {
  let model = models.get(species);
  if (!model) {
    model = (async () => {
      // The same file the page's 3D pet reads: fetched and decoded once.
      const file = await loadModelFile(MODEL_FILES[species]);
      const built = build(file.gltf.scene, file.gltf.animations);
      return {
        built,
        mixer: new THREE.AnimationMixer(built.root),
        fingerprint: await file.fingerprint,
      };
    })();
    // A failed load can be tried again on the next request.
    model.catch(() => models.delete(species));
    models.set(species, model);
  }
  return model;
}

function release() {
  renderer?.dispose();
  renderer?.forceContextLoss();
  renderer = null;
}

function draw(model: Model, look: ModelLook, size: number): Promise<Blob> {
  clearTimeout(idle);
  idle = setTimeout(release, IDLE_MS);
  renderer ??= new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x000000, 0);
  // The avatar box is 6:5.
  const width = size;
  const height = Math.round((size * 5) / 6);
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);

  const { built, mixer } = model;
  apply(built, look);
  mixer.stopAllAction();
  const pose = built.clips.get(look.pose);
  if (pose) mixer.clipAction(pose).reset().play();
  mixer.update(0);
  showMouth(built);

  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xffffff, STAGE.lightIntensity);
  light.position.set(...STAGE.light);
  scene.add(light);
  built.root.rotation.set(0, TURN, 0);
  scene.add(built.root);
  const shadowTexture = blobShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, 0.002, 0.02);
  shadow.rotation.set(-Math.PI / 2, 0, TURN);
  shadow.scale.set(0.75, 1.25, 1);
  scene.add(shadow);

  const camera = new THREE.PerspectiveCamera(
    STAGE.fov,
    width / height,
    0.1,
    20,
  );
  camera.position.set(...STAGE.camera);
  camera.lookAt(...STAGE.target);
  renderer.render(scene, camera);

  scene.remove(built.root);
  shadow.geometry.dispose();
  (shadow.material as THREE.Material).dispose();
  shadowTexture.dispose();

  const canvas = renderer.domElement;
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
      "image/png",
    ),
  );
}

async function openCache(): Promise<Cache | null> {
  try {
    return typeof caches === "undefined" ? null : await caches.open(CACHE);
  } catch {
    return null;
  }
}

function cacheRequest(key: string) {
  return new Request(`${location.origin}/__portraits/${key}.png`);
}

/**
 * A still picture of the 3D pet, for a small avatar.
 *
 * @param look - What the pet looks like (from `modelLook`).
 * @param size - Its width in device pixels (from `portraitSize`).
 * @returns An object URL for the PNG; it stays valid for the page's life.
 * @throws When the model can't load or the browser can't draw it; the
 *   caller keeps the SVG pet.
 */
export async function getPortrait(
  look: ModelLook,
  species: Species,
  size: number,
): Promise<string> {
  const model = await loadModel(species);
  const key = portraitKey(look, species, size, model.fingerprint);
  const known = urls.get(key);
  if (known) return known;

  const cache = await openCache();
  const cached = await cache?.match(cacheRequest(key)).catch(() => undefined);
  let blob = cached ? await cached.blob() : null;
  if (!blob) {
    // One picture at a time: the renderer and the model are shared.
    const drawn = queue.then(() => draw(model, look, size));
    queue = drawn.catch(() => undefined);
    blob = await drawn;
    if (cache) {
      await cache
        .put(
          cacheRequest(key),
          new Response(blob, { headers: { "Content-Type": "image/png" } }),
        )
        .catch(() => undefined);
      // Old looks pile up as pets change; keep the newest few.
      const keys = await cache.keys().catch(() => [] as readonly Request[]);
      for (const old of keys.slice(0, Math.max(0, keys.length - KEEP))) {
        await cache.delete(old).catch(() => false);
      }
    }
  }
  const url = urls.get(key) ?? URL.createObjectURL(blob);
  urls.set(key, url);
  return url;
}
