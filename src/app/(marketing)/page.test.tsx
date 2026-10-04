import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LandingPage from "./page";

describe("LandingPage", () => {
  it("leads with the tagline and the positioning right under it", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "For the days between vet visits.",
      }),
    ).toBeDefined();
    expect(screen.getByText(/supports, but does not replace/)).toBeDefined();
  });

  it("offers onboarding and the sample pet", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("link", { name: "Get started" }).getAttribute("href"),
    ).toBe("/onboarding");
    expect(
      screen
        .getByRole("link", { name: "Try with a sample pet" })
        .getAttribute("href"),
    ).toBe("/home");
  });

  it("promises never to steer owners away from the vet", () => {
    render(<LandingPage />);

    expect(
      screen.getByText("Never tells you a vet isn't needed"),
    ).toBeDefined();
    expect(screen.getByText("Never suggests medicine or doses")).toBeDefined();
  });
});
