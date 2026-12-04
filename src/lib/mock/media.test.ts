import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { createMockData } from "./index";
import { demoMediaUrl, demoPetPhotoUrl } from "./media";

describe("demoMediaUrl", () => {
  const data = createMockData(new Date("2026-10-04T02:00:00Z"));
  const clips = [...data.checks, ...data.checkIns].flatMap((item) =>
    item.media.filter((file) => file.kind === "video"),
  );

  it("gives every sample check's and check-in's clip a public file", () => {
    expect(clips.length).toBeGreaterThanOrEqual(3);
    for (const clip of clips) {
      const url = demoMediaUrl(clip.path);
      expect(url).toMatch(/^\/demo\/.+\.mp4$/);
      expect(existsSync(path.join("public", url!))).toBe(true);
    }
  });

  it("has nothing for files the demo doesn't ship", () => {
    expect(demoMediaUrl("mock/bantay/limp-voice.webm")).toBeNull();
    expect(demoMediaUrl("owner/checks/real-file.mp4")).toBeNull();
  });
});

describe("demoPetPhotoUrl", () => {
  it("gives every sample pet a public profile photo", () => {
    const { pets } = createMockData(new Date("2026-10-04T02:00:00Z"));
    expect(pets.length).toBeGreaterThanOrEqual(2);
    for (const pet of pets) {
      const url = demoPetPhotoUrl(pet.id);
      expect(url).toMatch(/^\/demo\/.+\.jpg$/);
      expect(existsSync(path.join("public", url!))).toBe(true);
    }
  });

  it("has nothing for an owner's pet", () => {
    expect(demoPetPhotoUrl("00000000-0000-4000-8000-000000000000")).toBeNull();
  });
});
