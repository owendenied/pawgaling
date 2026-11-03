import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { BRAND_COLORS } from "./brand-colors";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

describe("BRAND_COLORS", () => {
  it.each(Object.entries(BRAND_COLORS))(
    "%s matches its token in globals.css",
    (name, hex) => {
      const token = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, "i");
      expect(css.match(token)?.[1]?.toLowerCase()).toBe(hex);
    },
  );
});
