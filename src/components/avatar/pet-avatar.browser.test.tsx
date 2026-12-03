import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

// The pet's boxes are sized by Tailwind classes; without them the live
// canvas has no height to draw into.
import "@/app/globals.css";

import { defaultAvatarTraits } from "@/lib/pets/avatar-presets";

import { PetAvatar } from "./pet-avatar";
import { rivePetConfig, rivePetValues } from "./rive/pet-view-model";
import { peekStill } from "./rive/still-store";
import { AVATAR_MOODS, type PetAvatarProps } from "./types";

const PROPS: PetAvatarProps = {
  ...defaultAvatarTraits("dog"),
  species: "dog",
  "aria-label": "Bantay",
  health: 100,
  energy: 90,
  mood: AVATAR_MOODS.happy,
  bandage: 0,
  examined: false,
};

const CONFIG = rivePetConfig("dog");
const VALUES = rivePetValues(PROPS, PROPS);

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

/** Resolves once `done` is true, checking every frame for up to 25 s. */
function until(done: () => boolean, what = "the wait") {
  return new Promise<void>((resolve, reject) => {
    const started = Date.now();
    const check = () => {
      if (done()) resolve();
      else if (Date.now() - started > 25_000)
        reject(new Error(`Timed out: ${what}`));
      else requestAnimationFrame(check);
    };
    check();
  });
}

/**
 * Mounts a pet and records every renderer it goes through, from its very
 * first render, until it reaches `last`.
 */
async function renderers(props: Partial<PetAvatarProps>, last: string) {
  host?.remove();
  host = document.createElement("div");
  host.style.width = "320px";
  document.body.append(host);
  root = createRoot(host);
  const seen: string[] = [];
  const observer = new MutationObserver(() => record());
  const record = () => {
    const value = host
      ?.querySelector("[data-renderer]")
      ?.getAttribute("data-renderer");
    if (value && seen.at(-1) !== value) seen.push(value);
  };
  observer.observe(host, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["data-renderer"],
  });
  act(() => root!.render(<PetAvatar {...PROPS} {...props} />));
  record();
  await until(
    () => {
      record();
      return seen.includes(last);
    },
    `${last} after ${seen.join(" → ")}`,
  );
  observer.disconnect();
  return seen;
}

describe("PetAvatar without the drawn pet", () => {
  it("brings in the live pet, then hands over from its still next time", async () => {
    const first = await renderers({ stage: true }, "rive");
    expect(first).not.toContain("svg");
    expect(first.at(-1)).toBe("rive");
    // The live pet keeps one of its first frames as its still.
    await until(() => peekStill(CONFIG, VALUES).scene !== null);
    act(() => root?.unmount());

    const second = await renderers({ stage: true }, "rive");
    expect(second).toEqual(["still", "rive"]);
  }, 60_000);

  it("shows a small pet as a still of its scene", async () => {
    const seen = await renderers(
      { stage: false, mood: AVATAR_MOODS.neutral },
      "still",
    );
    expect(seen).not.toContain("svg");
    const image = host!.querySelector("img");
    expect(image?.src).toMatch(/^blob:/);
  }, 60_000);

  it("keeps the drawn pet for tap-to-point", async () => {
    const seen = await renderers({ onRegionTap: () => {} }, "svg");
    expect(seen).toEqual(["svg"]);
  });
});
