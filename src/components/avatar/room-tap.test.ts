import * as THREE from "three";
import { describe, expect, it } from "vitest";

import { tapAt } from "./room-model";

// A 100 × 100 canvas with a camera looking at the room's middle.
function stage() {
  const canvas = document.createElement("canvas");
  canvas.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const room = new THREE.Group();
  return { canvas, camera, room };
}

function box(name: string, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  // A tap node with several materials is a group holding its meshes.
  const node = new THREE.Group();
  node.name = name;
  node.position.z = z;
  node.add(mesh);
  return node;
}

const at = (x: number, y: number) =>
  new MouseEvent("click", { clientX: x, clientY: y });

describe("tapAt", () => {
  it("finds the place a piece of the room opens", () => {
    const { canvas, camera, room } = stage();
    room.add(box("Tap_records", 0));
    room.updateMatrixWorld();
    expect(tapAt(at(50, 50), canvas, camera, room, new THREE.Raycaster())).toBe(
      "records",
    );
  });

  it("ignores a piece hidden behind something in front of it", () => {
    const { canvas, camera, room } = stage();
    room.add(box("Tap_check", 0), box("Shelf", 2));
    room.updateMatrixWorld();
    expect(
      tapAt(at(50, 50), canvas, camera, room, new THREE.Raycaster()),
    ).toBeNull();
  });

  it("ignores a pointer off the piece or off the canvas", () => {
    const { canvas, camera, room } = stage();
    room.add(box("Tap_journal", 0));
    room.updateMatrixWorld();
    const raycaster = new THREE.Raycaster();
    expect(tapAt(at(2, 2), canvas, camera, room, raycaster)).toBeNull();
    expect(tapAt(at(150, 50), canvas, camera, room, raycaster)).toBeNull();
  });
});
