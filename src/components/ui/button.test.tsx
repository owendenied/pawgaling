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

  it("keeps the secondary border on links too", () => {
    const secondary = classes(buttonVariants({ variant: "secondary" }));
    expect(secondary).toContain("border-line");
    expect(secondary).not.toContain("border-transparent");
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
