import { describe, expect, it } from "vitest";

import { withPetHref } from "./nav-items";

describe("withPetHref", () => {
  it("keeps the active pet query on pet-scoped sections", () => {
    const id = "29796ee1-c4ff-44dd-901a-e78f7420ad09";
    expect(withPetHref("/home", id)).toBe(`/home?pet=${id}`);
    expect(withPetHref("/check", id)).toBe(`/check?pet=${id}`);
    expect(withPetHref("/recovery", id)).toBe(`/recovery?pet=${id}`);
    expect(withPetHref("/journal", id)).toBe(`/journal?pet=${id}`);
    expect(withPetHref("/records", id)).toBe(`/records?pet=${id}`);
  });

  it("leaves non-pet sections and empty selections unchanged", () => {
    const id = "29796ee1-c4ff-44dd-901a-e78f7420ad09";
    expect(withPetHref("/settings", id)).toBe("/settings");
    expect(withPetHref("/home", null)).toBe("/home");
    expect(withPetHref("/records", null)).toBe("/records");
  });
});
