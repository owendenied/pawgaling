import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { ConsentStep, type ConsentScreen } from "./consent-step";

// The flow's part: which of the two screens shows.
function Harness({
  start = "role",
  onAgree = () => {},
}: {
  start?: ConsentScreen;
  onAgree?: () => void;
}) {
  const [current, setCurrent] = useState<ConsentScreen>(start);
  return (
    <ConsentStep screen={current} onScreen={setCurrent} onAgree={onAgree} />
  );
}

it("starts with what Pawgaling is, and the emergency rule", () => {
  render(<Harness />);
  expect(
    screen.getByRole("heading", { name: "A companion, not a vet" }),
  ).toBeDefined();
  expect(
    screen.getByText(/It doesn't diagnose illness, prescribe treatment/),
  ).toBeDefined();
  expect(
    screen.getByText(/go to a vet now. Don't wait for the app/),
  ).toBeDefined();
  // The data terms wait for the second screen.
  expect(screen.queryByText(/We use Gemini's free tier/)).toBeNull();
});

it("names the Gemini free-tier terms before anything is shared", () => {
  render(<Harness start="data" />);
  expect(
    screen.getByRole("heading", { name: "Your photos and your data" }),
  ).toBeDefined();
  expect(screen.getByText(/We use Gemini's free tier/)).toBeDefined();
  expect(screen.getByText(/people at Google may read it/)).toBeDefined();
  expect(screen.getByText(/keep people's faces out of photos/)).toBeDefined();
  expect(
    screen.getByText(/we remove the location and other hidden details/),
  ).toBeDefined();
});

it("links Google's free-tier terms and the privacy notice in new tabs", () => {
  render(<Harness start="data" />);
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

it("states the deletion limits", () => {
  render(<Harness start="data" />);
  expect(
    screen.getByText(
      /not copies Google may have kept under its free-tier terms/,
    ),
  ).toBeDefined();
  expect(screen.getByText(/following the Data Privacy Act/)).toBeDefined();
});

it("confirms the owner's age in the second agreement", () => {
  render(<Harness start="data" />);
  const checkbox = screen.getByLabelText(
    /^I'm 18 or older \(or have a parent's or guardian's permission\), and I agree that my pet's photos, videos and voice notes, and the questions I ask about my pet, are processed by Google's Gemini API as described above\.$/,
  );
  expect(checkbox.getAttribute("type")).toBe("checkbox");
});

it("ties each agreement to its own screen, and only agrees once both are ticked", () => {
  const onAgree = vi.fn();
  render(<Harness onAgree={onAgree} />);

  const first = screen.getByRole("button", { name: "Continue" });
  expect(first.hasAttribute("disabled")).toBe(true);
  fireEvent.click(
    screen.getByLabelText(
      "I understand Pawgaling supports, but does not replace, my veterinarian.",
    ),
  );
  expect(first.hasAttribute("disabled")).toBe(false);
  fireEvent.click(first);

  const second = screen.getByRole("button", { name: "Continue" });
  expect(second.hasAttribute("disabled")).toBe(true);
  // Going back keeps the first tick.
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(
    (
      screen.getByLabelText(
        /supports, but does not replace/,
      ) as HTMLInputElement
    ).checked,
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  fireEvent.click(screen.getByLabelText(/processed by Google's Gemini API/));
  const agree = screen.getByRole("button", { name: "Continue" });
  expect(agree.hasAttribute("disabled")).toBe(false);
  fireEvent.click(agree);
  expect(onAgree).toHaveBeenCalledOnce();
});
