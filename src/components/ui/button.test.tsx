import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button, buttonVariants } from "./button";

const classes = (value: string) => value.split(/\s+/);

describe("buttonVariants", () => {
  it("keeps the emergency label at 24px, the size white on gumamela needs", () => {
    const emergency = classes(buttonVariants({ variant: "emergency" }));
    expect(emergency).toContain("text-2xl");
    expect(emergency).not.toContain("text-[17px]");
  });

  it("makes secondary tonal, with ube-ink text that passes on its tint", () => {
    const secondary = classes(buttonVariants({ variant: "secondary" }));
    expect(secondary).toContain("bg-ube-tint");
    expect(secondary).toContain("text-ube-ink");
    expect(secondary).not.toContain("text-ube");
  });

  it("keeps the outline border on links too", () => {
    const outline = classes(buttonVariants({ variant: "outline" }));
    expect(outline).toContain("border-line");
    expect(outline).not.toContain("border-transparent");
  });

  it("stands every pressable variant on an edge", () => {
    for (const variant of [
      "default",
      "secondary",
      "success",
      "destructive",
      "emergency",
    ] as const) {
      expect(classes(buttonVariants({ variant }))).toContain("edge");
    }
    expect(classes(buttonVariants({ variant: "ghost" }))).not.toContain("edge");
  });

  it("sets ink, never white, on the calamansi success button", () => {
    const success = classes(buttonVariants({ variant: "success" }));
    expect(success).toContain("text-ink");
    expect(success).not.toContain("text-white");
  });

  it("lies flat when disabled instead of fading", () => {
    const primary = classes(buttonVariants());
    expect(primary).toContain("disabled:bg-line");
    expect(primary).toContain("disabled:[--edge:transparent]");
    expect(primary.some((name) => name.includes("opacity-50"))).toBe(false);
  });

  it("lets extra classes win", () => {
    expect(classes(buttonVariants({ className: "h-14" }))).not.toContain(
      "h-12",
    );
  });

  it("gives <Button> the same classes as a link", () => {
    render(<Button variant="emergency">Go to a vet now</Button>);
    expect(screen.getByRole("button").className).toBe(
      buttonVariants({ variant: "emergency" }),
    );
  });
});
