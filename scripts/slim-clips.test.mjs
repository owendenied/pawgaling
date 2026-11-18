import { Document } from "@gltf-transform/core";
import { describe, expect, it } from "vitest";

import { CLIPS } from "../src/lib/avatar/model-contract";
import { dropSilentLayers, LAYERED_CLIPS } from "./slim-clips.mjs";

const Q0 = [0, 0, 0, 1];
const Q1 = [0, 0.38268, 0, 0.92388];

function pet() {
  const document = new Document();
  const buffer = document.createBuffer();
  const head = document.createNode("head");
  const tail = document.createNode("tail");
  const times = document
    .createAccessor()
    .setType("SCALAR")
    .setArray(new Float32Array([0, 0.5, 1]))
    .setBuffer(buffer);
  const clip = (name, tracks) => {
    const animation = document.createAnimation(name);
    for (const [node, values] of tracks) {
      const output = document
        .createAccessor()
        .setType("VEC4")
        .setArray(new Float32Array([...values[0], ...values[1], ...values[2]]))
        .setBuffer(buffer);
      const sampler = document
        .createAnimationSampler()
        .setInput(times)
        .setOutput(output)
        .setInterpolation("LINEAR");
      animation
        .addSampler(sampler)
        .addChannel(
          document
            .createAnimationChannel()
            .setTargetNode(node)
            .setTargetPath("rotation")
            .setSampler(sampler),
        );
    }
    return animation;
  };
  clip("pose_stand", [
    [head, [Q0, Q0, Q0]],
    [tail, [Q0, Q0, Q0]],
  ]);
  return { document, head, tail, clip };
}

describe("LAYERED_CLIPS", () => {
  it("matches the clips the app plays on top of a pose", () => {
    expect([...LAYERED_CLIPS].sort()).toEqual(
      [
        ...CLIPS.moods,
        ...CLIPS.actions,
        ...CLIPS.reactions,
        ...CLIPS.idles,
      ].sort(),
    );
  });
});

describe("dropSilentLayers", () => {
  it("drops a layered channel that never leaves pose_stand's first frame", () => {
    const { document, head, tail, clip } = pet();
    const wave = clip("wave", [
      [head, [Q0, Q0, Q0]],
      [tail, [Q0, Q1, Q0]],
    ]);
    expect(dropSilentLayers(document)).toBe(1);
    expect(wave.listChannels().map((c) => c.getTargetNode())).toEqual([tail]);
    expect(wave.listSamplers()).toHaveLength(1);
  });

  it("treats q and -q as the same rotation", () => {
    const { document, head, tail, clip } = pet();
    const minus = Q0.map((v) => -v);
    clip("pant", [
      [head, [minus, minus, minus]],
      [tail, [Q0, Q1, Q0]],
    ]);
    expect(dropSilentLayers(document)).toBe(1);
  });

  it("keeps a layered channel that holds a different value", () => {
    const { document, head, tail, clip } = pet();
    const tilt = clip("head_tilt", [
      [head, [Q1, Q1, Q1]],
      [tail, [Q0, Q1, Q0]],
    ]);
    expect(dropSilentLayers(document)).toBe(0);
    expect(tilt.listChannels()).toHaveLength(2);
  });

  it("leaves whole-body clips alone", () => {
    const { document, head, tail, clip } = pet();
    const sit = clip("pose_sit", [
      [head, [Q0, Q0, Q0]],
      [tail, [Q0, Q0, Q0]],
    ]);
    expect(dropSilentLayers(document)).toBe(0);
    expect(sit.listChannels()).toHaveLength(2);
  });

  it("keeps one channel in a clip that adds nothing at all", () => {
    const { document, head, tail, clip } = pet();
    const still = clip("still", [
      [head, [Q0, Q0, Q0]],
      [tail, [Q0, Q0, Q0]],
    ]);
    expect(dropSilentLayers(document)).toBe(1);
    expect(still.listChannels()).toHaveLength(1);
  });
});
