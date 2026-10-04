import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import LandingPage from "./page";

it("shows the app name, tagline and positioning", () => {
  render(<LandingPage />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Pawgaling" }),
  ).toBeDefined();
  expect(screen.getByText("For the days between vet visits.")).toBeDefined();
  expect(screen.getByText(/supports, but does not replace/)).toBeDefined();
});

it("lets anyone try the app with a sample pet", () => {
  render(<LandingPage />);

  const link = screen.getByRole("link", { name: "Try with a sample pet" });
  expect(link.getAttribute("href")).toBe("/home");
});
