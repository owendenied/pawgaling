import { describe, expect, it } from "vitest";

import { BRAND_COLORS } from "./brand-colors";
import { appIconSvg, PAW_MARK } from "./paw-mark";

function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}

describe("appIconSvg", () => {
  it("draws the white w-paw on ube", () => {
    const doc = parse(appIconSvg("rounded"));
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.querySelector("rect")?.getAttribute("fill")).toBe(
      BRAND_COLORS.ube,
    );
    expect(doc.querySelector("polyline")?.getAttribute("stroke")).toBe(
      BRAND_COLORS.white,
    );
    expect(doc.querySelectorAll("ellipse")).toHaveLength(PAW_MARK.beans.length);
  });

  it("rounds the corners by a quarter, or not at all", () => {
    expect(
      parse(appIconSvg("rounded")).querySelector("rect")?.getAttribute("rx"),
    ).toBe("128");
    expect(
      parse(appIconSvg("square")).querySelector("rect")?.getAttribute("rx"),
    ).toBe("0");
  });
});
