import { describe, expect, it } from "vitest";

import { startingDpr } from "./quality";

describe("startingDpr", () => {
  it("starts a modest phone at its plain pixels", () => {
    expect(startingDpr({ devicePixelRatio: 3, deviceMemory: 4 })).toBe(1);
    expect(startingDpr({ devicePixelRatio: 3, hardwareConcurrency: 4 })).toBe(
      1,
    );
  });

  it("uses the screen's own ratio elsewhere, up to 2", () => {
    expect(
      startingDpr({
        devicePixelRatio: 3,
        deviceMemory: 8,
        hardwareConcurrency: 8,
      }),
    ).toBe(2);
    expect(startingDpr({ devicePixelRatio: 1.5, deviceMemory: 8 })).toBe(1.5);
  });

  it("assumes a ratio of 1 when the screen reports none", () => {
    expect(startingDpr({ devicePixelRatio: 0 })).toBe(1);
  });
});
