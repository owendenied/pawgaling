import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { createMockData } from "./index";
import { demoMediaUrl } from "./media";

describe("demoMediaUrl", () => {
  const checks = createMockData(new Date("2026-10-04T02:00:00Z")).checks;
  const clips = checks.flatMap((check) =>
    check.media.filter((item) => item.kind === "video"),
  );

  it("gives every sample check's clip a public file", () => {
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
