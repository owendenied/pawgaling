import { describe, expect, it } from "vitest";

import { qrCode } from "./qr";

const LINK = "https://www.pawgaling.app/s/q3K9vXo2bT7mLwPz4RcYhN8sJd1aEuFg";

describe("qrCode", () => {
  it("makes a standard-size code with a four-module quiet zone", () => {
    const { size } = qrCode(LINK);
    // A version-v code is 17 + 4v modules wide, plus 4 blank on each side.
    const modules = size - 8;
    expect((modules - 17) % 4).toBe(0);
    expect(modules).toBeGreaterThanOrEqual(21);
  });

  it("draws the top-left finder pattern just inside the quiet zone", () => {
    const { path } = qrCode(LINK);
    // The finder's outer ring is dark along its whole top row.
    for (let col = 4; col < 11; col += 1) {
      expect(path).toContain(`M${col} 4h1v1h-1z`);
    }
    // Nothing is drawn in the quiet zone.
    expect(path).not.toMatch(/M[0-3] |M\d+ [0-3]h/);
  });

  it("gives the same code for the same link and a different one otherwise", () => {
    expect(qrCode(LINK)).toEqual(qrCode(LINK));
    expect(qrCode(LINK).path).not.toBe(qrCode(`${LINK}x`).path);
  });
});
