import { describe, expect, it } from "vitest";

import { LOW_DPR, MAX_SWINGS, nextSharpness, startingDpr } from "./quality";

describe("nextSharpness", () => {
  const sharp = { dpr: 2, swings: 0 };

  it("ignores a smooth device that is already as sharp as it gets", () => {
    let current = sharp;
    for (let report = 0; report < 20; report++) {
      current = nextSharpness(current, "incline", 2);
    }
    expect(current).toBe(sharp);
  });

  it("steps down when frames slow and back up when they recover", () => {
    const low = nextSharpness(sharp, "decline", 2);
    expect(low).toEqual({ dpr: LOW_DPR, swings: 1 });
    expect(nextSharpness(low, "incline", 2)).toEqual({ dpr: 2, swings: 2 });
  });

  it("settles low after a few real swings", () => {
    let current = sharp;
    for (let swing = 0; swing < 10; swing++) {
      current = nextSharpness(current, "decline", 2);
      current = nextSharpness(current, "incline", 2);
    }
    expect(current).toEqual({ dpr: LOW_DPR, swings: MAX_SWINGS });
  });

  it("never changes a device that starts at plain pixels", () => {
    const plain = { dpr: LOW_DPR, swings: 0 };
    expect(nextSharpness(plain, "decline", LOW_DPR)).toBe(plain);
    expect(nextSharpness(plain, "incline", LOW_DPR)).toBe(plain);
  });
});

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
