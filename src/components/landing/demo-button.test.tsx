import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DemoButton } from "./demo-button";

describe("DemoButton", () => {
  it("says the demo is starting while its form is sent", async () => {
    // An action that never finishes keeps the form pending.
    render(
      <form action={() => new Promise<void>(() => {})}>
        <DemoButton>Try it with a sample pet</DemoButton>
      </form>,
    );

    const button = screen.getByRole("button", {
      name: "Try it with a sample pet",
    });
    expect(button.getAttribute("aria-disabled")).toBeNull();

    fireEvent.click(button);

    const pending = await screen.findByRole("button", {
      name: "Opening the sample pet…",
    });
    expect(pending.getAttribute("aria-disabled")).toBe("true");
  });
});
