import { describe, expect, it } from "vitest";

import { defaultAvatarTraits } from "@/lib/pets/avatar-presets";
import { AVATAR_FIGURES } from "@/lib/types/pet";

import { AVATAR_MOODS } from "../types";
import { rivePetConfig, rivePetValues } from "./pet-view-model";
import {
  clearStills,
  peekStill,
  requestStill,
  stillKey,
  subscribeStills,
  type PetStill,
} from "./still-store";

const STATE = {
  health: 100,
  energy: 90,
  mood: AVATAR_MOODS.happy,
  bandage: 0,
  examined: false,
} as const;

async function opaqueShare(url: string) {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d")!;
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  let opaque = 0;
  for (let i = 3; i < data.length; i += 16) if (data[i] > 64) opaque += 1;
  return opaque / (data.length / 16);
}

/** Asks for a pet's still and waits until it arrives (or fails). */
function stillFor(
  config: ReturnType<typeof rivePetConfig>,
  values: ReturnType<typeof rivePetValues>,
) {
  requestStill(config, values);
  return new Promise<PetStill>((resolve) => {
    const check = () => {
      const current = peekStill(config, values);
      if (current.scene || current.failed) {
        stop();
        resolve(current);
      }
    };
    const stop = subscribeStills(check);
    check();
  });
}

/** The saved record for a key, straight from IndexedDB. */
function savedRecord(key: string) {
  return new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open("pawgaling-pet-stills");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const read = open.result
        .transaction("stills")
        .objectStore("stills")
        .get(key);
      read.onerror = () => reject(read.error);
      read.onsuccess = () => {
        open.result.close();
        resolve(read.result);
      };
    };
  });
}

describe("pet stills", () => {
  it.each([
    [
      "dog standing",
      "dog",
      { ...defaultAvatarTraits("dog"), figure: AVATAR_FIGURES.side },
    ],
    ["dog sitting", "dog", defaultAvatarTraits("dog")],
    ["Aspin", "dog", defaultAvatarTraits("dog", "Aspin")],
    [
      "big dog",
      "dog",
      {
        ...defaultAvatarTraits("dog"),
        figure: AVATAR_FIGURES.side,
        build: 2,
        ears: 4,
      },
    ],
    [
      "cat standing",
      "cat",
      { ...defaultAvatarTraits("cat"), figure: AVATAR_FIGURES.side },
    ],
    ["cat sitting", "cat", defaultAvatarTraits("cat")],
    [
      "big cat",
      "cat",
      { ...defaultAvatarTraits("cat"), figure: AVATAR_FIGURES.side, build: 2 },
    ],
  ] as const)(
    "draws the %s scene and its face",
    async (_name, species, traits) => {
      const config = rivePetConfig(species);
      const values = rivePetValues({ ...traits, species }, STATE);
      const still = await stillFor(config, values);
      expect(still.failed).toBe(false);
      expect(await opaqueShare(still.scene!)).toBeGreaterThan(0.05);
      expect(await opaqueShare(still.face!)).toBeGreaterThan(0.3);
    },
    30_000,
  );

  it("keeps a still on the device for the next visit", async () => {
    const config = rivePetConfig("cat");
    const values = rivePetValues(
      { ...defaultAvatarTraits("cat"), species: "cat" },
      { ...STATE, mood: AVATAR_MOODS.neutral },
    );
    const drawn = await stillFor(config, values);
    expect(drawn.failed).toBe(false);
    // Written just after it's shown.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(await savedRecord(stillKey(config, values))).toMatchObject({
      scene: expect.any(Blob),
      face: expect.any(Blob),
    });

    clearStills();
    expect(peekStill(config, values).scene).toBeNull();
    const again = await stillFor(config, values);
    expect(again.scene).toMatch(/^blob:/);
    expect(again.scene).not.toBe(drawn.scene);
  }, 30_000);

  it("draws distinct stills for standing, seated, and large cats", async () => {
    const config = rivePetConfig("cat");
    const base = { ...defaultAvatarTraits("cat"), species: "cat" as const };
    const standing = await stillFor(
      config,
      rivePetValues({ ...base, figure: AVATAR_FIGURES.side, build: 0 }, STATE),
    );
    const seated = await stillFor(
      config,
      rivePetValues(
        { ...base, figure: AVATAR_FIGURES.seated, build: 0 },
        STATE,
      ),
    );
    const large = await stillFor(
      config,
      rivePetValues({ ...base, figure: AVATAR_FIGURES.side, build: 2 }, STATE),
    );
    const bytes = async (url: string) =>
      new Uint8Array(await (await fetch(url)).arrayBuffer());
    const sameBytes = (left: Uint8Array, right: Uint8Array) =>
      left.length === right.length &&
      left.every((byte, index) => byte === right[index]);
    const [a, b, c] = await Promise.all([
      bytes(standing.scene!),
      bytes(seated.scene!),
      bytes(large.scene!),
    ]);
    expect(sameBytes(a, b)).toBe(false);
    expect(sameBytes(a, c)).toBe(false);
  }, 30_000);
});
