import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ColorPicker } from "./color-picker";

const SWATCHES = [
  { hex: "#1F1D24", name: "Black" },
  { hex: "#E8964F", name: "Ginger" },
];

describe("ColorPicker", () => {
  it("names the colour and opens its swatches in place", () => {
    const onChange = vi.fn();
    render(
      <ColorPicker
        label="Main coat"
        value="#e8964f"
        swatches={SWATCHES}
        onChange={onChange}
      />,
    );
    const toggle = screen.getByRole("button", { name: /Main coat/ });
    expect(toggle.textContent).toContain("Ginger");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Ginger" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Black" }));
    expect(onChange).toHaveBeenCalledWith("#1F1D24");
  });

  it("calls a colour off the swatches custom, and fine-tunes its shade", () => {
    const onChange = vi.fn();
    render(
      <ColorPicker
        label="Left eye"
        value="#123456"
        swatches={SWATCHES}
        onChange={onChange}
      />,
    );
    const toggle = screen.getByRole("button", { name: /Left eye/ });
    expect(toggle.textContent).toContain("Custom");
    fireEvent.click(toggle);
    fireEvent.change(screen.getByLabelText("Shade"), {
      target: { value: "80" },
    });
    const [hex] = onChange.mock.calls[0] as [string];
    expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(hex).not.toBe("#123456");
  });
});
