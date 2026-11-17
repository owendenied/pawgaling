import { describe, expect, it } from "vitest";

import { hexToHsl, hslToHex, isHex, luminance } from "./hsl";

describe("hexToHsl and hslToHex", () => {
  it("round-trip a coat colour", () => {
    for (const hex of ["#C68642", "#1F1D24", "#F7F4EE", "#6FA8D6"]) {
      expect(hslToHex(hexToHsl(hex))).toBe(hex);
    }
  });

  it("read a grey as hue 0 and saturation 0", () => {
    expect(hexToHsl("#808080")).toEqual({ h: 0, s: 0, l: 128 / 255 });
  });

  it("place pure colours on the wheel", () => {
    expect(hexToHsl("#FF0000").h).toBe(0);
    expect(hexToHsl("#00FF00").h).toBe(120);
    expect(hexToHsl("#0000FF").h).toBe(240);
  });
});

describe("isHex", () => {
  it("accepts only 6-digit hex colours", () => {
    expect(isHex("#C68642")).toBe(true);
    expect(isHex("#C86")).toBe(false);
    expect(isHex("C68642")).toBe(false);
  });
});

describe("luminance", () => {
  it("runs from black to white", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#FFFFFF")).toBe(1);
  });
});
