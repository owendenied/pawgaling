import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { ConsentStep } from "./consent-step";

it("names the Gemini free-tier terms before anything is shared", () => {
  render(<ConsentStep onAgree={() => {}} />);
  expect(screen.getByText(/We use Gemini's free tier/)).toBeDefined();
  expect(screen.getByText(/people at Google may read it/)).toBeDefined();
});

it("only continues once both boxes are checked", () => {
  const onAgree = vi.fn();
  render(<ConsentStep onAgree={onAgree} />);
  const next = screen.getByRole("button", { name: "Continue" });

  fireEvent.click(screen.getByLabelText(/supports, but does not replace/));
  expect(next.hasAttribute("disabled")).toBe(true);

  fireEvent.click(screen.getByLabelText(/processed by Google's Gemini API/));
  expect(next.hasAttribute("disabled")).toBe(false);

  fireEvent.click(next);
  expect(onAgree).toHaveBeenCalledOnce();
});
