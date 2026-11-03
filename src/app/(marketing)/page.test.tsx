import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LandingPage from "./page";

vi.mock("@/lib/auth/actions", () => ({ startDemo: vi.fn() }));

describe("LandingPage", () => {
  it("leads with the tagline and the positioning", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "For the days between vet visits.",
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", {
        name: "A companion to veterinary care, never a replacement for it.",
      }),
    ).toBeDefined();
    expect(screen.getByText(/supports, but does not replace/)).toBeDefined();
  });

  it("opens the web app, and offers the sample pet", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("link", { name: "Open Pawgaling" }).getAttribute("href"),
    ).toBe("/home");
    // The demo starts from a form, so link prefetching can't start it.
    expect(
      screen
        .getByRole("button", { name: "Or try it with a sample pet" })
        .closest("form"),
    ).not.toBeNull();
  });

  it("never sends the Android button to a dead link", () => {
    render(<LandingPage />);

    // A button that opens a note, not a link to an app that isn't out yet.
    expect(
      screen.getByRole("button", { name: "Get the Android app" }),
    ).toBeDefined();
    expect(screen.queryByRole("link", { name: /Android/ })).toBeNull();
  });

  it("promises never to steer owners away from the vet", () => {
    render(<LandingPage />);

    expect(
      screen.getByText("Never tells you a vet isn't needed"),
    ).toBeDefined();
    expect(screen.getByText("Never suggests medicine or doses")).toBeDefined();
    expect(
      screen.getByText("Sends you straight to a vet in an emergency"),
    ).toBeDefined();
  });

  it("ends with the sample pet, again from a form", () => {
    render(<LandingPage />);

    expect(
      screen
        .getByRole("button", { name: "Try it with a sample pet" })
        .closest("form"),
    ).not.toBeNull();
  });
});
