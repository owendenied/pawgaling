import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LandingPage from "./page";

vi.mock("@/lib/auth/actions", () => ({ startDemo: vi.fn() }));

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

  it("offers sign-up and the sample pet", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("link", { name: "Get started" }).getAttribute("href"),
    ).toBe("/sign-up");
    // The demo starts from a form, so link prefetching can't start it.
    expect(
      screen
        .getByRole("button", { name: "Try with a sample pet" })
        .closest("form"),
    ).not.toBeNull();
  });

  it("promises never to steer owners away from the vet", () => {
    render(<LandingPage />);

    expect(
      screen.getByText("Never tells you a vet isn't needed"),
    ).toBeDefined();
    expect(screen.getByText("Never suggests medicine or doses")).toBeDefined();
  });
});
