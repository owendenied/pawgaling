import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { TraitsReading } from "@/app/(onboarding)/onboarding/actions";

import { RevealStep } from "./reveal-step";

vi.mock("@/app/(onboarding)/onboarding/actions", () => ({}));
// jsdom has no Web Animations API; the burst is decoration anyway.
vi.mock("@/components/design/confetti", () => ({ Confetti: () => null }));

const TRAITS = {
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: 1,
  ears: 1,
  tail: 1,
  build: 1,
};

function renderStep(...readings: TraitsReading[]) {
  const read = vi.fn<() => Promise<TraitsReading>>();
  for (const reading of readings) read.mockResolvedValueOnce(reading);
  render(
    <RevealStep
      name="Kape"
      species="dog"
      photoUrl="blob:kape"
      read={read}
      onBack={() => {}}
      onChoosePhoto={() => {}}
    />,
  );
  return read;
}

it("offers a retry when Pawgaling is busy, then reveals the avatar", async () => {
  const read = renderStep(
    { status: "busy" },
    { status: "found", traits: TRAITS, confidence: 0.9 },
  );
  expect(
    await screen.findByRole("heading", { name: "Pawgaling is busy right now" }),
  ).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(
    await screen.findByRole("heading", { name: "Meet Kape!" }),
  ).toBeDefined();
  expect(read).toHaveBeenCalledTimes(2);
});

it("lets the owner set the look by hand when the photo can't be read", async () => {
  renderStep({ status: "limit" });
  await screen.findByRole("heading", {
    name: "That's a lot of photos for today",
  });
  fireEvent.click(
    await screen.findByRole("button", { name: "Set the look yourself" }),
  );
  expect(
    screen.getByRole("heading", { name: "Make Kape's avatar" }),
  ).toBeDefined();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

it("keeps the editor behind Adjust the look when the reading is sure", async () => {
  renderStep({ status: "found", traits: TRAITS, confidence: 0.9 });
  expect(
    await screen.findByRole("heading", { name: "Meet Kape!" }),
  ).toBeDefined();
  expect(screen.getByRole("link", { name: "Looks like Kape!" })).toBeDefined();
  expect(screen.queryByRole("heading", { name: "Adjust the look" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Adjust the look" }));
  expect(
    screen.getByRole("heading", { name: "Adjust the look" }),
  ).toBeDefined();
});

it("ignores a photo result that arrives after the owner switches to manual editing", async () => {
  let finish!: (result: TraitsReading) => void;
  const read = vi.fn(
    () =>
      new Promise<TraitsReading>((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <RevealStep
      name="Kape"
      species="dog"
      breed="Aspin"
      photoUrl="blob:kape"
      read={read}
      onBack={() => {}}
      onChoosePhoto={() => {}}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Set the look yourself" }),
  );
  await act(async () => {
    finish({ status: "found", traits: TRAITS, confidence: 0.95 });
  });
  expect(
    screen.getByRole("heading", { name: "Make Kape's avatar" }),
  ).toBeDefined();
  expect(
    screen.getByRole("radio", { name: "Half-flop / button" }),
  ).toHaveProperty("checked", true);
});

it("asks the owner to check an answer the reading isn't sure about", async () => {
  renderStep({ status: "found", traits: TRAITS, confidence: 0.4 });
  expect(
    await screen.findByText(/We're not sure about this one/),
  ).toBeDefined();
  // The editor opens by itself.
  expect(
    screen.getByRole("heading", { name: "Adjust the look" }),
  ).toBeDefined();
  expect(screen.queryByRole("button", { name: "Adjust the look" })).toBeNull();
});

it("names the species the photo shows when it isn't the owner's", async () => {
  renderStep({ status: "other-species", seen: "cat" });
  expect(
    await screen.findByRole("heading", { name: "This looks like a cat" }),
  ).toBeDefined();
  expect(
    screen.getByRole("button", { name: "Change the photo or species" }),
  ).toBeDefined();
});
