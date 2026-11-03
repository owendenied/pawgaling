import { describe, expect, it } from "vitest";

import {
  coatTone,
  contrastRatio,
  mixHex,
  parseHex,
  relativeLuminance,
} from "./coat";

describe("parseHex", () => {
  it("reads #rrggbb in either case", () => {
    expect(parseHex("#C68642")).toEqual({ r: 0xc6, g: 0x86, b: 0x42 });
    expect(parseHex("#c68642")).toEqual({ r: 0xc6, g: 0x86, b: 0x42 });
  });

  it("refuses anything else", () => {
    expect(parseHex("#fff")).toBeNull();
    expect(parseHex("tan")).toBeNull();
    expect(parseHex("")).toBeNull();
  });
});

describe("mixHex", () => {
  it("moves a color toward another by the amount", () => {
    expect(mixHex("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixHex("#000000", "#ffffff", 1)).toBe("#ffffff");
  });

  it("clamps the amount and keeps an unreadable color as it is", () => {
    expect(mixHex("#000000", "#ffffff", 2)).toBe("#ffffff");
    expect(mixHex("#000000", "#ffffff", -1)).toBe("#000000");
    expect(mixHex("tan", "#ffffff", 0.5)).toBe("tan");
  });
});

describe("relativeLuminance and contrastRatio", () => {
  it("match the WCAG formula at the ends", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBe(1);
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#c68642", "#c68642")).toBe(1);
  });

  it("are null for a color that can't be read", () => {
    expect(relativeLuminance("tan")).toBeNull();
    expect(contrastRatio("tan", "#ffffff")).toBeNull();
  });
});

describe("coatTone", () => {
  it("calls black and dark brown coats dark", () => {
    expect(coatTone("#231f22")).toBe("dark");
    expect(coatTone("#3a3438")).toBe("dark");
    expect(coatTone("#4a2e1c")).toBe("dark");
  });

  it("calls white and cream coats light", () => {
    expect(coatTone("#ffffff")).toBe("light");
    expect(coatTone("#efe3cf")).toBe("light");
    expect(coatTone("#ebdcc4")).toBe("light");
  });

  it("calls tan, orange and grey coats mid", () => {
    expect(coatTone("#c68642")).toBe("mid");
    expect(coatTone("#e0913f")).toBe("mid");
    expect(coatTone("#8a8d91")).toBe("mid");
  });

  it("treats an unreadable coat as mid", () => {
    expect(coatTone("tan")).toBe("mid");
  });
});
