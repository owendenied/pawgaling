import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

// cn drops conflicting classes, so it must recognize the custom brand
// token names; otherwise it could silently drop or keep the wrong class.
describe("cn", () => {
  it("keeps the last of two brand background colors", () => {
    expect(cn("bg-ube", "bg-mango")).toBe("bg-mango");
  });

  it("keeps a brand text color next to a text size", () => {
    expect(cn("text-lg", "text-ube")).toBe("text-lg text-ube");
  });
});
