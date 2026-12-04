import { describe, expect, it } from "vitest";

import {
  COAT_INK_CONTRAST,
  COAT_INK_FALLBACK,
  PAPER,
  coatInk,
  contrastRatio,
} from "./coat-ink";

/** Hue in degrees, from the sRGB channels (HSL hue is close enough here). */
function hueOf(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r!, g!, b!);
  const min = Math.min(r!, g!, b!);
  const d = max - min;
  const h =
    max === r
      ? ((g! - b!) / d) % 6
      : max === g
        ? (b! - r!) / d + 2
        : (r! - g!) / d + 4;
  return (h * 60 + 360) % 360;
}

describe("contrastRatio", () => {
  it("matches the WCAG extremes", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });

  it("treats a colour that isn't a hex as no contrast", () => {
    expect(contrastRatio("tomato", "#ffffff")).toBe(1);
  });
});

describe("coatInk", () => {
  it("gives the sample dog's orange coat a dark caramel that reads on paper", () => {
    const ink = coatInk("#E8944F");
    expect(ink).not.toBe(COAT_INK_FALLBACK);
    expect(contrastRatio(ink, PAPER)).toBeGreaterThanOrEqual(COAT_INK_CONTRAST);
    // Keeps the coat's warm hue instead of drifting to red or yellow.
    expect(Math.abs(hueOf(ink) - hueOf("#E8944F"))).toBeLessThan(12);
  });

  it("keeps every coloured coat above 4.5:1 on paper", () => {
    for (const coat of [
      "#F2D7A6",
      "#C4733A",
      "#7A4A2A",
      "#5A7FB8",
      "#B85A4A",
    ]) {
      expect(contrastRatio(coatInk(coat), PAPER)).toBeGreaterThanOrEqual(
        COAT_INK_CONTRAST,
      );
    }
  });

  it("uses ink for black, white and grey coats", () => {
    for (const coat of ["#111111", "#FFFFFF", "#8C8C8C", "#2E2E33"]) {
      expect(coatInk(coat)).toBe(COAT_INK_FALLBACK);
    }
  });

  it("uses ink when the coat isn't a hex colour", () => {
    expect(coatInk("")).toBe(COAT_INK_FALLBACK);
    expect(coatInk("brown")).toBe(COAT_INK_FALLBACK);
  });
});
