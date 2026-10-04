import { describe, expect, it } from "vitest";

import { MAX_PHOTO_BYTES, PhotoError, preparePhoto } from "./prepare-photo";

// Re-encoding needs a real canvas, so the e2e tests cover the happy path.
describe("preparePhoto", () => {
  it("rejects files that aren't images", async () => {
    const file = new File(["%PDF"], "card.pdf", { type: "application/pdf" });
    await expect(preparePhoto(file)).rejects.toEqual(
      new PhotoError("not-image"),
    );
  });

  it("rejects photos over the size cap", async () => {
    const file = new File([new Uint8Array(MAX_PHOTO_BYTES + 1)], "big.jpg", {
      type: "image/jpeg",
    });
    await expect(preparePhoto(file)).rejects.toEqual(new PhotoError("too-big"));
  });
});
