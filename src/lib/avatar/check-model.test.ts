import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Document, NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { describe, expect, it } from "vitest";

import type { Species } from "@/lib/types/common";

import { checkModel } from "./check-model";
import {
  ALL_CLIPS,
  BANDAGE_HEAL,
  BANDAGES,
  BODY_MESH,
  COAT_ATTRIBUTES,
  MATERIALS,
  MODEL_FILES,
  MODEL_SPECIES,
  REGION_ATTRIBUTES,
  requiredNodes,
  RIG,
  SHAPE_KEYS,
  variantMeshes,
} from "./model-contract";

const SHAPED = new Set<string>([BODY_MESH]);

// A model that meets the contract: one small triangle per node, standing
// 1 m tall, with every name, shape key, clip, material and texture.
function contractModel(species: Species) {
  const document = new Document();
  const buffer = document.createBuffer();
  const scene = document.createScene("Scene");
  document.getRoot().setDefaultScene(scene);
  for (const name of variantMeshes(species)) SHAPED.add(name);

  const triangle = () =>
    document
      .createAccessor()
      .setType("VEC3")
      .setArray(new Float32Array([0, 0, 0, 0, 1, 0, 0.3, 0, 0]))
      .setBuffer(buffer);
  const coat = document.createMaterial("Coat");
  const nodes = new Map<string, Node>();
  for (const name of requiredNodes(species)) {
    const node = document.createNode(name);
    if (name !== RIG) {
      const primitive = document
        .createPrimitive()
        .setAttribute("POSITION", triangle());
      const mesh = document.createMesh(name).addPrimitive(primitive);
      if (SHAPED.has(name)) {
        primitive.setMaterial(coat);
        for (const attribute of [...COAT_ATTRIBUTES, ...REGION_ATTRIBUTES]) {
          primitive.setAttribute(
            attribute,
            document
              .createAccessor()
              .setType("VEC4")
              // The body carries every region and marking somewhere.
              .setArray(new Float32Array(12).fill(name === BODY_MESH ? 1 : 0))
              .setBuffer(buffer),
          );
        }
        for (const key of SHAPE_KEYS) {
          primitive.addTarget(
            document
              .createPrimitiveTarget(key)
              .setAttribute("POSITION", triangle()),
          );
        }
        mesh.setExtras({ targetNames: [...SHAPE_KEYS] });
      }
      if (BANDAGES.includes(name)) {
        primitive.addTarget(
          document
            .createPrimitiveTarget(BANDAGE_HEAL)
            .setAttribute("POSITION", triangle()),
        );
        mesh.setExtras({ targetNames: [BANDAGE_HEAL] });
      }
      node.setMesh(mesh);
    }
    scene.addChild(node);
    nodes.set(name, node);
  }
  const joints = Array.from({ length: 20 }, (_, i) =>
    document.createNode(`bone_${i}`),
  );
  document.createSkin("Rig").setSkeleton(joints[0]);
  for (const joint of joints) document.getRoot().listSkins()[0].addJoint(joint);
  for (const clip of ALL_CLIPS) document.createAnimation(clip);
  for (const name of MATERIALS) {
    if (name !== "Coat") document.createMaterial(name);
  }
  return { document, nodes };
}

describe("checkModel", () => {
  for (const species of ["dog", "cat"] as const) {
    it(`passes a ${species} model that meets the contract`, () => {
      const { document } = contractModel(species);
      expect(checkModel(document, species, 300_000)).toEqual([]);
    });
  }

  it("names every missing node, shape key and clip", () => {
    const { document, nodes } = contractModel("dog");
    nodes.get("Hit_tail")!.dispose();
    nodes
      .get("Ears_7")!
      .getMesh()!
      .setExtras({ targetNames: ["blink"] });
    document
      .getRoot()
      .listAnimations()
      .find((clip) => clip.getName() === "wave")!
      .dispose();

    const problems = checkModel(document, "dog", 300_000);
    expect(problems).toContain('Missing node "Hit_tail"');
    expect(
      problems.some((p) =>
        p.startsWith('"Ears_7" is missing shape keys: build_small'),
      ),
    ).toBe(true);
    expect(problems).toContain('"Ears_7" has shape keys without names');
    expect(problems).toContain("Missing clips: wave");
  });

  it("names a bandage that can't shrink as the pet heals", () => {
    const { document, nodes } = contractModel("dog");
    nodes.get("Bandage_tail")!.getMesh()!.setExtras({ targetNames: [] });

    expect(checkModel(document, "dog", 300_000)).toContain(
      '"Bandage_tail" is missing the shape key "bandage_heal"',
    );
  });

  it("needs one more ear variant for every new ear trait value", () => {
    const { document, nodes } = contractModel("cat");
    nodes.get("Ears_7")!.dispose();
    expect(checkModel(document, "cat", 300_000)).toContain(
      'Missing node "Ears_7"',
    );
  });

  it("needs the coat's pattern values on every ear and tail variant", () => {
    const { nodes, document } = contractModel("dog");
    nodes
      .get("Tail_3")!
      .getMesh()!
      .listPrimitives()[0]
      .setAttribute("_MARKINGS", null);
    expect(checkModel(document, "dog", 300_000)).toContain(
      '"Tail_3" is missing coat attributes: _MARKINGS',
    );
  });

  it("needs the body regions on every part of the body", () => {
    const { nodes, document } = contractModel("dog");
    nodes
      .get("Ears_2")!
      .getMesh()!
      .listPrimitives()[0]
      .setAttribute("_REGIONS1", null);
    expect(checkModel(document, "dog", 300_000)).toContain(
      '"Ears_2" is missing region attributes: _REGIONS1',
    );
  });

  it("names body regions and markings whose values went missing", () => {
    const { nodes, document } = contractModel("dog");
    const body = nodes.get(BODY_MESH)!.getMesh()!.listPrimitives()[0];
    body.getAttribute("_REGIONS1")!.setArray(new Float32Array(12));
    body.getAttribute("_MARKINGS")!.setArray(new Float32Array(12));
    const problems = checkModel(document, "dog", 300_000);
    expect(problems).toContain(
      "Body regions painted nowhere: chest, belly, back, front_left_leg",
    );
    expect(problems).toContain(
      "Markings painted nowhere on the body: muzzleMask, blaze, socks",
    );
  });

  it("names a trait shape key that doesn't reshape the coat", () => {
    const { nodes, document } = contractModel("dog");
    const body = nodes.get(BODY_MESH)!.getMesh()!.listPrimitives()[0];
    body
      .listTargets()
      [SHAPE_KEYS.indexOf("muzzle_long")].getAttribute("POSITION")!
      .setArray(new Float32Array(9));
    expect(checkModel(document, "dog", 300_000)).toContain(
      "Body shape keys that don't reshape the coat: muzzle_long",
    );
  });

  it("holds the file to its size budget", () => {
    const { document } = contractModel("dog");
    expect(checkModel(document, "dog", 2 * 1024 * 1024)).toContain(
      "The file is 2.00 MB, over 1.5 MB",
    );
  });

  it("rejects a pet that isn't to scale", () => {
    const { document, nodes } = contractModel("dog");
    nodes.get(BODY_MESH)!.setScale([1, 4, 1]);
    expect(
      checkModel(document, "dog", 300_000).some((p) =>
        p.startsWith("The pet is 4.00 m tall"),
      ),
    ).toBe(true);
  });

  it("rejects vertices weighted to more than four bones", () => {
    const { document, nodes } = contractModel("dog");
    const extra = document
      .createAccessor()
      .setType("VEC4")
      .setArray(new Uint8Array(12));
    nodes
      .get(BODY_MESH)!
      .getMesh()!
      .listPrimitives()[0]
      .setAttribute("JOINTS_1", extra);
    expect(checkModel(document, "dog", 300_000)).toContain(
      '"Body" uses more than 4 bone weights per vertex',
    );
  });
});

describe("MODEL_SPECIES", () => {
  it("lists exactly the species with a committed model", () => {
    const committed = (["dog", "cat"] as const).filter((species) =>
      existsSync(join(process.cwd(), "public", MODEL_FILES[species])),
    );
    expect([...MODEL_SPECIES].sort()).toEqual([...committed].sort());
  });
});

// Every model committed under public/avatar/ is held to the contract.
// A species without a model yet is skipped.
describe("committed models", async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ "meshopt.decoder": MeshoptDecoder });

  for (const species of ["dog", "cat"] as const) {
    const path = join(process.cwd(), "public", MODEL_FILES[species]);
    it.skipIf(!existsSync(path))(
      `${species} model meets the contract`,
      async () => {
        const bytes = readFileSync(path);
        const document = await io.readBinary(new Uint8Array(bytes));
        expect(checkModel(document, species, bytes.byteLength)).toEqual([]);
      },
    );
  }
});
