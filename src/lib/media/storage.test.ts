import { expect, it } from "vitest";

import {
  checkFolder,
  isOwnedStoragePath,
  photoFolder,
  typeOfPath,
  uploadType,
} from "./storage";

it("keeps each owner's files in their own folders", () => {
  expect(photoFolder("abc")).toBe("abc/photos/");
  expect(checkFolder("abc")).toBe("abc/checks/");
});

it("accepts the bucket's file types, ignoring codec details", () => {
  expect(uploadType("audio/webm;codecs=opus")).toBe("audio/webm");
  expect(uploadType("VIDEO/MP4")).toBe("video/mp4");
  expect(uploadType("image/png")).toBeNull();
  expect(uploadType("")).toBeNull();
});

it("reads a saved file's type back from its extension", () => {
  expect(typeOfPath("abc/checks/1.mp4")).toBe("video/mp4");
  expect(typeOfPath("abc/checks/2.M4A")).toBe("audio/mp4");
  expect(typeOfPath("abc/checks/3.png")).toBeNull();
  expect(typeOfPath("abc/checks/4")).toBeNull();
});

it("accepts only safe, directly owned folder paths and rejects traversal", () => {
  const owner = "11111111-1111-4111-8111-111111111111";
  expect(isOwnedStoragePath(owner, "photos", `${owner}/photos/a.jpg`)).toBe(
    true,
  );
  expect(isOwnedStoragePath(owner, "checks", `${owner}/checks/clip.mp4`)).toBe(
    true,
  );
  expect(isOwnedStoragePath(owner, "cards", `${owner}/cards/card.jpg`)).toBe(
    true,
  );
  for (const bad of [
    `${owner}/cards/../photos/a.jpg`,
    `${owner}/photos/a.jpg\n${owner}/photos/b.jpg`,
    `${owner}/photos/a.mp4`,
    `${owner}/photos/sub/a.jpg`,
    `${owner}/photos/a.jpg?token=1`,
    `other/photos/a.jpg`,
  ]) {
    expect(isOwnedStoragePath(owner, "photos", bad), bad).toBe(false);
  }
});
