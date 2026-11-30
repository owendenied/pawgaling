import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UrgencyMeter } from "./urgency-meter";

function segments(container: HTMLElement) {
  const meter = container.querySelector("[data-urgency-meter]");
  return { meter, parts: Array.from(meter?.children ?? []) };
}

describe("UrgencyMeter", () => {
  it("is hidden from screen readers, since the badge says the label", () => {
    const { container } = render(<UrgencyMeter urgency="monitor" />);
    expect(segments(container).meter?.getAttribute("aria-hidden")).toBe("true");
  });

  it("fills from the calm end up to the result's level", () => {
    const filled = (urgency: "monitor" | "see_vet_soon" | "go_now") => {
      const { container } = render(<UrgencyMeter urgency={urgency} />);
      return segments(container).parts.map(
        (part) => !part.className.includes("bg-line"),
      );
    };
    expect(filled("monitor")).toEqual([true, false, false]);
    expect(filled("see_vet_soon")).toEqual([true, true, false]);
    expect(filled("go_now")).toEqual([true, true, true]);
  });

  it("keeps gumamela for go_now only", () => {
    for (const urgency of ["monitor", "see_vet_soon"] as const) {
      const { container } = render(<UrgencyMeter urgency={urgency} />);
      expect(container.innerHTML).not.toContain("bg-gumamela");
    }
  });
});
