import * as THREE from "three";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import type { RoomPalette } from "@/lib/rooms/palettes";
import {
  FRAME_PHOTO,
  KEEPSAKE_NODES,
  TAP_NODES,
  UNLIT_MATERIALS,
} from "@/lib/rooms/room-contract";

import { outlineMaterial, toonMaterial, toonRamp } from "./toon";

/*
 * Turning a room's model into the pet's home: flat toon materials coloured
 * by design tokens, an ink outline on the furniture, the pet's spots, the
 * cameras for each layout, and the fan's blades ready to spin.
 */

// Furniture sits further from the camera than the pet, so its line is a
// little heavier to read at the same weight.
const OUTLINE_WIDTH = 0.012;
const UNLIT = new Set<string>(UNLIT_MATERIALS);
// The sky behind the window has no outline: it's the view, not a thing.
const NO_OUTLINE = new Set(["Sky", FRAME_PHOTO]);

export interface BuiltRoom {
  root: THREE.Object3D;
  /** Each material, by name, to colour from the palette. */
  materials: Map<string, THREE.MeshToonMaterial | THREE.MeshBasicMaterial>;
  /** Where the pet goes, by spot name, in the room's space. */
  spots: Map<string, THREE.Vector3>;
  /** The cameras the room was framed with, by node name. */
  cameras: Map<string, THREE.PerspectiveCamera>;
  /** The fan's blades, turning about their hub. */
  fan: THREE.Object3D | null;
  /**
   * The picture in the wall frame, with a material of its own (the
   * Polaroids share the "Photo" one); null in a room without a frame.
   */
  frame: { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial } | null;
  /** The keepsakes, by name ("medal"), hidden until earned. */
  keepsakes: Map<string, THREE.Object3D>;
}

/**
 * Clones the shared room model for one page: toon materials (the sky's
 * unlit), outlines on the furniture, and its spots, cameras and fan.
 */
export function buildRoom(scene: THREE.Object3D): BuiltRoom {
  const root = scene.clone(true);
  const ramp = toonRamp();
  const outline = outlineMaterial(BRAND_COLORS.ink, OUTLINE_WIDTH);
  const materials = new Map<
    string,
    THREE.MeshToonMaterial | THREE.MeshBasicMaterial
  >();
  const spots = new Map<string, THREE.Vector3>();
  const cameras = new Map<string, THREE.PerspectiveCamera>();
  const meshes: THREE.Mesh[] = [];
  root.updateMatrixWorld(true);
  root.traverse((object) => {
    if (object.name.startsWith("Spot_")) {
      spots.set(object.name, object.getWorldPosition(new THREE.Vector3()));
    }
    const camera = object as THREE.PerspectiveCamera;
    if (camera.isPerspectiveCamera) {
      // The camera may sit under its node (glTF turns it to look down -Z).
      const name = camera.name.startsWith("Cam_")
        ? camera.name
        : (camera.parent?.name ?? "");
      if (name.startsWith("Cam_"))
        cameras.set(name.replace(/_Orientation$/, ""), camera);
    }
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });

  for (const mesh of meshes) {
    const source = mesh.material as THREE.Material;
    let material = materials.get(source.name);
    if (!material) {
      material = UNLIT.has(source.name)
        ? new THREE.MeshBasicMaterial({ color: "#ffffff" })
        : toonMaterial("#ffffff", ramp);
      material.name = source.name;
      materials.set(source.name, material);
    }
    mesh.material = material;
    // A node with several materials is a group of meshes, one each, so
    // the node's name may be the mesh's or its group's.
    if (
      !NO_OUTLINE.has(mesh.name) &&
      !NO_OUTLINE.has(mesh.parent?.name ?? "")
    ) {
      const hull = mesh.clone() as THREE.Mesh;
      hull.material = outline;
      hull.position.set(0, 0, 0);
      hull.rotation.set(0, 0, 0);
      hull.scale.set(1, 1, 1);
      mesh.add(hull);
    }
  }

  // The frame's picture is unlit, tinted by the room's light (see
  // `paintRoom`) so it dims at night with the room, and never outlined.
  let frame: BuiltRoom["frame"] = null;
  const node = root.getObjectByName(FRAME_PHOTO);
  const frameMesh = (node as THREE.Mesh | undefined)?.isMesh
    ? (node as THREE.Mesh)
    : (node?.children.find((child) => (child as THREE.Mesh).isMesh) as
        THREE.Mesh | undefined);
  if (frameMesh) {
    const material = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    material.name = FRAME_PHOTO;
    frameMesh.material = material;
    frame = { mesh: frameMesh, material };
  }

  const keepsakes = new Map<string, THREE.Object3D>();
  for (const name of KEEPSAKE_NODES) {
    const keepsake = root.getObjectByName(name);
    if (!keepsake) continue;
    keepsake.visible = false;
    keepsakes.set(name.replace("Keepsake_", ""), keepsake);
  }

  return {
    root,
    materials,
    spots,
    cameras,
    fan: hubbed(root.getObjectByName("Fan_blades")),
    frame,
    keepsakes,
  };
}

/**
 * Puts the fan's blades in a pivot at their hub, so turning the pivot
 * spins them in place. The blades face the room (their hub's axis is the
 * room's depth axis, z).
 */
function hubbed(blades: THREE.Object3D | undefined): THREE.Object3D | null {
  if (!blades?.parent) return null;
  const hub = new THREE.Box3()
    .setFromObject(blades)
    .getCenter(new THREE.Vector3());
  const pivot = new THREE.Group();
  pivot.name = "Fan_pivot";
  blades.parent.add(pivot);
  pivot.position.copy(blades.parent.worldToLocal(hub.clone()));
  pivot.attach(blades);
  return pivot;
}

/**
 * Shows the keepsakes the pet has earned and hides the rest.
 *
 * @param keepsakes - Their names, as `earnedKeepsakes` gives them.
 */
export function showKeepsakes(room: BuiltRoom, keepsakes: readonly string[]) {
  for (const [name, node] of room.keepsakes) {
    node.visible = keepsakes.includes(name);
  }
}

/** Colours the room for a palette (the time of day). */
export function paintRoom(room: BuiltRoom, palette: RoomPalette) {
  for (const [name, material] of room.materials) {
    const hex = palette.colors[name];
    if (hex) material.color.set(hex);
  }
  // The framed picture keeps its colours, under the room's light.
  room.frame?.material.color.set(palette.light);
}

// The frame's picture is 4:5, drawn at this size; the card behind a
// picture without its own background (a portrait) is warm.
const FRAME_SIZE = { width: 240, height: 300 };
const FRAME_CARD = "#ffe3a3";

/**
 * Puts a picture in the wall frame, cropped to fill it, on a warm card
 * (a portrait of the pet has no background of its own). Drawn through a
 * canvas, so any size or shape of picture fits.
 *
 * @param room - The built room.
 * @param url - The picture: a signed photo link or a portrait's blob URL.
 * @returns The texture now in the frame (dispose it when replaced), or
 *   null when the room has no frame or the picture can't load.
 */
export async function framePicture(
  room: BuiltRoom,
  url: string,
): Promise<THREE.CanvasTexture | null> {
  if (!room.frame) return null;
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  try {
    await image.decode();
  } catch {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = FRAME_SIZE.width;
  canvas.height = FRAME_SIZE.height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = FRAME_CARD;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.max(
    canvas.width / image.naturalWidth,
    canvas.height / image.naturalHeight,
  );
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(
    image,
    (canvas.width - width) / 2,
    (canvas.height - height) / 2,
    width,
    height,
  );
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // glTF texture coordinates start at the top left, as the canvas does.
  texture.flipY = false;
  room.frame.material.map = texture;
  room.frame.material.needsUpdate = true;
  return texture;
}

/**
 * Points a camera the way the room's camera for a layout looks, with its
 * lens; the aspect stays the canvas's own.
 */
export function frameRoom(
  room: BuiltRoom,
  camera: THREE.PerspectiveCamera,
  layout: "phone" | "desktop",
) {
  const from = room.cameras.get(
    layout === "phone" ? "Cam_phone" : "Cam_desktop",
  );
  if (!from) return;
  from.updateWorldMatrix(true, false);
  from.matrixWorld.decompose(camera.position, camera.quaternion, camera.scale);
  camera.fov = from.fov;
  camera.near = 0.1;
  camera.far = 40;
  camera.updateProjectionMatrix();
}

/** A place in the pet's home that a piece of the room opens. */
export type RoomTap = "records" | "journal" | "check";

const TAPS: Record<(typeof TAP_NODES)[number], RoomTap> = {
  Tap_records: "records",
  Tap_journal: "journal",
  Tap_check: "check",
};

/**
 * The place a pointer is over: the first thing it meets in the room, if
 * that's a piece that opens a place (walls and furniture in front hide
 * what's behind them).
 *
 * @param event - A pointer or mouse event on the canvas.
 * @returns The place, or null.
 */
export function tapAt(
  event: MouseEvent,
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  room: THREE.Object3D,
  raycaster: THREE.Raycaster,
): RoomTap | null {
  const rect = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) return null;
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObject(room, true)[0];
  for (
    let node: THREE.Object3D | null = hit?.object ?? null;
    node;
    node = node.parent
  ) {
    if (node.name in TAPS) return TAPS[node.name as keyof typeof TAPS];
  }
  return null;
}
