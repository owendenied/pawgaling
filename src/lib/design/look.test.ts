import { describe, expect, it } from "vitest";

import { LOOK_COOKIE, parseLook } from "./look";

describe("parseLook", () => {
  it("turns on the new look only when it's asked for by name", () => {
    expect(parseLook("lambing")).toBe("lambing");
  });

  it("keeps the released look for anything else", () => {
    expect(parseLook(undefined)).toBe("classic");
    expect(parseLook("")).toBe("classic");
    expect(parseLook("Lambing")).toBe("classic");
    expect(parseLook("classic")).toBe("classic");
  });

  it("names its cookie like the app's other settings", () => {
    expect(LOOK_COOKIE).toBe("pawgaling-look");
  });
});
