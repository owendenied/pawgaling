import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/lib/copy/language-provider";

import { StreakBadge } from "./streak-badge";

// The provider refreshes the route when the cookie and the saved setting
// disagree; there's no router in a unit test.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

describe("StreakBadge", () => {
  it("says the same words in every language", () => {
    const taglish = render(<StreakBadge days={3} label="of doses given" />);
    expect(taglish.container.textContent).toContain("3-day care streak");
    const english = render(
      <LanguageProvider language="english">
        <StreakBadge days={3} label="of doses given" />
      </LanguageProvider>,
    );
    expect(english.container.textContent).toContain("3-day care streak");
  });

  it("tells screen readers what it counts, with the right plural", () => {
    const one = render(<StreakBadge days={1} label="of doses given" />);
    expect(one.container.querySelector(".sr-only")?.textContent).toBe(
      "1 day of doses given",
    );
    const three = render(<StreakBadge days={3} label="of doses given" />);
    expect(three.container.querySelector(".sr-only")?.textContent).toBe(
      "3 days of doses given",
    );
  });

  it("is never shown at zero", () => {
    const { container } = render(
      <StreakBadge days={0} label="of doses given" />,
    );
    expect(container.textContent).toBe("");
  });
});
