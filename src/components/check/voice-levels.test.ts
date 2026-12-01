import { describe, expect, it } from "vitest";

import { barLevels, formatElapsed } from "./voice-levels";

// An analyser with fftSize 128 gives 64 frequency bins.
const bins = (value: (bin: number) => number) =>
  Uint8Array.from({ length: 64 }, (_, bin) => value(bin));

describe("barLevels", () => {
  it("gives one height per bar", () => {
    expect(barLevels(bins(() => 0))).toHaveLength(24);
    expect(
      barLevels(
        bins(() => 0),
        10,
      ),
    ).toHaveLength(10);
  });

  it("keeps a sliver of height in silence and caps at full height", () => {
    expect(new Set(barLevels(bins(() => 0)))).toEqual(new Set([0.08]));
    expect(new Set(barLevels(bins(() => 255)))).toEqual(new Set([1]));
  });

  it("follows where the sound is: low voice bins lift the first bars", () => {
    const levels = barLevels(bins((bin) => (bin < 12 ? 200 : 0)));
    expect(levels[0]).toBeGreaterThan(0.5);
    expect(levels.at(-1)).toBe(0.08);
  });

  it("ignores the DC bin", () => {
    expect(barLevels(bins((bin) => (bin === 0 ? 255 : 0)))[0]).toBe(0.08);
  });
});

describe("formatElapsed", () => {
  it("writes m:ss", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(7_400)).toBe("0:07");
    expect(formatElapsed(60_000)).toBe("1:00");
    expect(formatElapsed(-50)).toBe("0:00");
  });
});
