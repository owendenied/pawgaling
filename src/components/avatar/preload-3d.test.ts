import { describe, expect, it } from "vitest";

import { holdBackDownloads, preloadUrls } from "./preload-3d";

describe("preloadUrls", () => {
  it("lists each species once, then the rooms in order", () => {
    expect(
      preloadUrls(["dog", "dog", "cat"], ["living-room", "backyard"]),
    ).toEqual([
      "/avatar/dog.glb",
      "/avatar/cat.glb",
      "/rooms/living-room.glb",
      "/rooms/backyard.glb",
    ]);
  });

  it("skips a species nobody has", () => {
    expect(preloadUrls(["cat"], [])).toEqual(["/avatar/cat.glb"]);
    expect(preloadUrls([], ["living-room"])).toEqual([
      "/rooms/living-room.glb",
    ]);
  });
});

describe("holdBackDownloads", () => {
  it("downloads when the browser says nothing about the connection", () => {
    expect(holdBackDownloads(undefined)).toBe(false);
    expect(holdBackDownloads({})).toBe(false);
    expect(holdBackDownloads({ effectiveType: "4g" })).toBe(false);
  });

  it("holds back on the data saver and on 3G or slower", () => {
    expect(holdBackDownloads({ saveData: true, effectiveType: "4g" })).toBe(
      true,
    );
    for (const effectiveType of ["slow-2g", "2g", "3g"]) {
      expect(holdBackDownloads({ effectiveType })).toBe(true);
    }
  });
});
