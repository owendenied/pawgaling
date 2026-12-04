import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LambingProvider } from "@/components/lambing/look-context";

import { TriageProblem } from "./triage-problem";

function renderProblem(
  problem: "busy" | "limit",
  props: { titled?: boolean; actions?: boolean } = {},
) {
  const onRetry = vi.fn();
  render(
    <LambingProvider pets={[]} faces={[]}>
      <TriageProblem
        problem={problem}
        name="Bantay"
        petId="p1"
        onRetry={onRetry}
        {...props}
      />
    </LambingProvider>,
  );
  return onRetry;
}

describe("a check that couldn't finish, in the new look", () => {
  it("says why, that it's saved, and that a vet never waits for the app", () => {
    const onRetry = renderProblem("busy");
    expect(screen.getByRole("alert").textContent).toContain(
      "Pawgaling is busy right now",
    );
    expect(
      screen.getByText("Everything you sent about Bantay is saved."),
    ).toBeTruthy();
    expect(screen.getByText(/Go to a vet now\./)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("link", { name: "Earlier checks" }).getAttribute("href"),
    ).toBe("/journal?pet=p1&show=checks");
  });

  it("offers no retry when trying again can't help", () => {
    renderProblem("limit");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(screen.getByRole("link", { name: "Earlier checks" })).toBeTruthy();
  });

  it("leaves the title and buttons to the flow when asked", () => {
    renderProblem("busy", { titled: false, actions: false });
    expect(screen.getByRole("alert").textContent).not.toContain(
      "Pawgaling is busy right now",
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
