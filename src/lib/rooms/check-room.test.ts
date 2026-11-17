import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, it } from "vitest";

import { checkRoom } from "./check-room";
import {
  CAMERAS,
  FRAME_PHOTO,
  requiredRoomNodes,
  ROOM_FILES,
  ROOMS,
  type Room,
} from "./room-contract";

// A room that meets the contract: one small triangle per node, cameras,
// a photo plane with texture coordinates, and a token-named material.
function contractRoom(room: Room = "living-room") {
  const document = new Document();
  const buffer = document.createBuffer();
  const scene = document.createScene("Scene");
  const wall = document.createMaterial("Wall");
  const accessor = (type: "VEC3" | "VEC2", values: number[]) =>
    document
      .createAccessor()
      .setType(type)
      .setArray(new Float32Array(values))
      .setBuffer(buffer);
  const nodes = new Map<string, ReturnType<Document["createNode"]>>();
  for (const name of requiredRoomNodes(room)) {
    const node = document.createNode(name);
    if ((CAMERAS as readonly string[]).includes(name)) {
      node.setCamera(document.createCamera(name).setType("perspective"));
    } else if (!name.startsWith("Spot_")) {
      const primitive = document
        .createPrimitive()
        .setMaterial(wall)
        .setAttribute(
          "POSITION",
          accessor("VEC3", [0, 0, 0, 0, 1, 0, 1, 0, 0]),
        );
      if (name === FRAME_PHOTO) {
        primitive.setAttribute(
          "TEXCOORD_0",
          accessor("VEC2", [0, 0, 0, 1, 1, 0]),
        );
      }
      node.setMesh(document.createMesh(name).addPrimitive(primitive));
    }
    scene.addChild(node);
    nodes.set(name, node);
  }
  return { document, nodes };
}

describe("checkRoom", () => {
  it("passes each room that meets its contract", () => {
    for (const room of ROOMS) {
      expect(checkRoom(contractRoom(room).document, 1000, room)).toEqual([]);
    }
  });

  it("holds each room to its own parts", () => {
    expect(
      checkRoom(contractRoom("living-room").document, 1000, "clinic-corner"),
    ).toContain('Missing node "ExamMat"');
  });

  it("passes a room that meets the contract", () => {
    expect(checkRoom(contractRoom().document, 1000, "living-room")).toEqual([]);
  });

  it("names every missing node and camera", () => {
    const { document, nodes } = contractRoom();
    nodes.get("Spot_lie")!.dispose();
    nodes.get("Cam_desktop")!.getCamera()!.dispose();
    expect(checkRoom(document, 1000, "living-room")).toEqual([
      'Missing node "Spot_lie"',
      '"Cam_desktop" isn\'t a camera',
    ]);
  });

  it("needs every material to be a design token", () => {
    const { document } = contractRoom();
    document.createMaterial("Chartreuse");
    expect(checkRoom(document, 1000, "living-room")).toContain(
      'Material "Chartreuse" has no design token',
    );
  });

  it("needs texture coordinates on the photo frame", () => {
    const { document, nodes } = contractRoom();
    nodes
      .get(FRAME_PHOTO)!
      .getMesh()!
      .listPrimitives()[0]
      .setAttribute("TEXCOORD_0", null);
    expect(checkRoom(document, 1000, "living-room")).toContain(
      '"Frame_photo" has no texture coordinates',
    );
  });

  it("holds the file to its size budget", () => {
    expect(
      checkRoom(contractRoom().document, 2 * 1024 * 1024, "living-room"),
    ).toContain("The file is 2.00 MB, over 1 MB");
  });
});

// Every committed room is held to the contract.
describe("committed rooms", async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder });

  for (const room of ROOMS) {
    it(`${room} meets the contract`, async () => {
      const bytes = readFileSync(
        join(process.cwd(), "public", ROOM_FILES[room]),
      );
      const document = await io.readBinary(new Uint8Array(bytes));
      expect(checkRoom(document, bytes.byteLength, room)).toEqual([]);
    });
  }
});
