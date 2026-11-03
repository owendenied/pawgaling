import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Wordmark } from "./wordmark";

describe("Wordmark", () => {
  it("reads as the one word pawgaling", () => {
    render(<Wordmark />);
    const mark = screen.getByRole("img", { name: "pawgaling" });
    // The letters and the paw are hidden, so nothing is read twice.
    for (const child of mark.children) {
      expect(child.getAttribute("aria-hidden")).toBe("true");
    }
    expect(mark.textContent).toBe("pagaling");
  });

  it("gives a link its name", () => {
    render(
      <a href="/home">
        <Wordmark />
      </a>,
    );
    expect(screen.getByRole("link", { name: "pawgaling" })).toBeDefined();
  });

  it("uses ink letters and an ube paw on light surfaces", () => {
    render(<Wordmark />);
    const mark = screen.getByRole("img", { name: "pawgaling" });
    expect(mark.className).toContain("text-ink");
    expect(mark.querySelector("svg")?.getAttribute("class")).toContain(
      "text-ube",
    );
  });

  it("uses white letters and a mango paw on ube", () => {
    render(<Wordmark tone="white" />);
    const mark = screen.getByRole("img", { name: "pawgaling" });
    expect(mark.className).toContain("text-white");
    expect(mark.querySelector("svg")?.getAttribute("class")).toContain(
      "text-mango",
    );
  });
});
