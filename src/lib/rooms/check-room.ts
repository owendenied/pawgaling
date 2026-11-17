import type { Document, Node } from "@gltf-transform/core";

import {
  FRAME_PHOTO,
  requiredRoomNodes,
  ROOM_BUDGET,
  ROOM_MATERIAL_TOKENS,
  ROOM_PARTS,
  type Room,
} from "./room-contract";

function triangles(node: Node): number {
  let count = 0;
  for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
    const indices = primitive.getIndices();
    count +=
      (indices?.getCount() ??
        primitive.getAttribute("POSITION")?.getCount() ??
        0) / 3;
  }
  return count;
}

/**
 * Checks a room's GLB against the room contract.
 *
 * @param document - The parsed GLB.
 * @param bytes - The file's size.
 * @param room - Which room it is.
 * @returns Every problem found, in plain words; empty when the room
 *   meets the contract.
 */
export function checkRoom(
  document: Document,
  bytes: number,
  room: Room,
): string[] {
  const problems: string[] = [];
  const root = document.getRoot();
  const nodes = new Map(root.listNodes().map((node) => [node.getName(), node]));

  for (const name of requiredRoomNodes(room)) {
    if (!nodes.has(name)) problems.push(`Missing node "${name}"`);
  }
  for (const name of ["Cam_phone", "Cam_desktop"]) {
    const node = nodes.get(name);
    if (node && !node.getCamera()) {
      problems.push(`"${name}" isn't a camera`);
    }
  }

  // Every material is coloured by a design token.
  for (const material of root.listMaterials()) {
    if (!(material.getName() in ROOM_MATERIAL_TOKENS)) {
      problems.push(`Material "${material.getName()}" has no design token`);
    }
  }

  const photo = ROOM_PARTS[room].includes(FRAME_PHOTO)
    ? nodes.get(FRAME_PHOTO)?.getMesh()?.listPrimitives()[0]
    : undefined;
  if (photo && !photo.getAttribute("TEXCOORD_0")) {
    problems.push(`"${FRAME_PHOTO}" has no texture coordinates`);
  }

  const total = root
    .listNodes()
    .reduce((sum, node) => sum + triangles(node), 0);
  if (total > ROOM_BUDGET.triangles) {
    problems.push(
      `${Math.round(total)} triangles, over ${ROOM_BUDGET.triangles}`,
    );
  }
  if (bytes > ROOM_BUDGET.bytes) {
    problems.push(
      `The file is ${(bytes / 1024 / 1024).toFixed(2)} MB, over ${ROOM_BUDGET.bytes / 1024 / 1024} MB`,
    );
  }
  return problems;
}
