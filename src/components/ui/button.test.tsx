import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button, buttonVariants } from "./button";

const classes = (value: string) => value.split(/\s+/);

describe("buttonVariants", () => {
  it("keeps the secondary border on links too", () => {
    const secondary = classes(buttonVariants({ variant: "secondary" }));
    expect(secondary).toContain("border-border");
    expect(secondary).not.toContain("border-transparent");
  });

  it("lets extra classes win", () => {
    expect(classes(buttonVariants({ className: "h-14" }))).not.toContain(
      "h-12",
    );
  });

  it("gives <Button> the same classes as a link", () => {
    render(<Button variant="secondary">Cancel</Button>);
    expect(screen.getByRole("button").className).toBe(
      buttonVariants({ variant: "secondary" }),
    );
  });
});
