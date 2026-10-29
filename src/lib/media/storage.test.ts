import { expect, it } from "vitest";

import { checkFolder, photoFolder, uploadType } from "./storage";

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
