import { expect, it } from "vitest";

import { checkFolder, photoFolder, typeOfPath, uploadType } from "./storage";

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
