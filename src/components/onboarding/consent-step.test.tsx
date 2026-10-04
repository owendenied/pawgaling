import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { ConsentStep } from "./consent-step";

it("names the Gemini free-tier terms before anything is shared", () => {
  render(<ConsentStep onAgree={() => {}} />);
  expect(screen.getByText(/We use Gemini's free tier/)).toBeDefined();
  expect(screen.getByText(/people at Google may read it/)).toBeDefined();
});

it("links Google's free-tier terms and the privacy notice in new tabs", () => {
  render(<ConsentStep onAgree={() => {}} />);
  const terms = screen.getByRole("link", { name: /Google's free-tier terms/ });
  const privacy = screen.getByRole("link", { name: /Read the privacy notice/ });

  expect(terms.getAttribute("href")).toBe(
    "https://ai.google.dev/gemini-api/terms",
  );
  expect(privacy.getAttribute("href")).toBe("/privacy");
  for (const link of [terms, privacy]) {
    expect(link.getAttribute("target")).toBe("_blank");
  }
});

it("states the emergency rule, deletion limits and the age requirement", () => {
  render(<ConsentStep onAgree={() => {}} />);
  expect(
    screen.getByText(/go to a vet now. Don't wait for the app/),
  ).toBeDefined();
  expect(
    screen.getByText(
      /not copies Google may have kept under its free-tier terms/,
    ),
  ).toBeDefined();
  expect(screen.getByText(/following the Data Privacy Act/)).toBeDefined();
  expect(
    screen.getByText(
      /18 or older, or have a parent's or guardian's permission/,
    ),
  ).toBeDefined();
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
