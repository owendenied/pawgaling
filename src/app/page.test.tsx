import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Home from "./page";

it("shows the app name and tagline", () => {
  render(<Home />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Pawgaling" }),
  ).toBeDefined();
  expect(screen.getByText("For the days between vet visits.")).toBeDefined();
});
