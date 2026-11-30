import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { AVATAR_EARS, AVATAR_FIGURES } from "@/lib/types/pet";

import { OnboardingFlow } from "./onboarding-flow";

const mocks = vi.hoisted(() => ({
  savePet: vi.fn(),
  readPetTraits: vi.fn(),
  uploadPhoto: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/app/(onboarding)/onboarding/actions", () => ({
  savePet: mocks.savePet,
  readPetTraits: mocks.readPetTraits,
  recordConsent: vi.fn(),
}));
vi.mock("@/lib/media/upload-media", () => ({ uploadPhoto: mocks.uploadPhoto }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));

it("saves an edited breed preset without a photo or AI request", async () => {
  mocks.savePet.mockResolvedValue({ petId: "saved-pet" });
  render(<OnboardingFlow saving consented closeHref="/" />);

  fireEvent.change(screen.getByLabelText("Your pet's name"), {
    target: { value: "Kape" },
  });
  fireEvent.click(screen.getByRole("radio", { name: "Dog" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  // No photo: the photo screen lets the owner go on without one.
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(screen.getByRole("radio", { name: "Aspin" }));
  fireEvent.click(screen.getByRole("radio", { name: "I know it" }));
  fireEvent.change(screen.getByLabelText("Birthday"), {
    target: { value: "2024-03-01" },
  });
  fireEvent.click(screen.getByRole("radio", { name: "Female" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  expect(
    screen.getByRole("heading", { name: "Make Kape's avatar" }),
  ).toBeDefined();
  expect(
    screen.getByRole("radio", { name: "Half-flop / button" }),
  ).toHaveProperty("checked", true);
  // The look is in tabs: the preset is under Coat, the bandana under
  // Extras.
  fireEvent.click(screen.getByRole("tab", { name: "Coat" }));
  fireEvent.change(screen.getByLabelText("Breed preset"), {
    target: { value: "Poodle" },
  });
  fireEvent.click(screen.getByRole("tab", { name: "Extras" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Bandana" }));
  fireEvent.click(screen.getByRole("button", { name: "Looks like Kape!" }));

  await waitFor(() =>
    expect(mocks.push).toHaveBeenCalledWith("/home?pet=saved-pet"),
  );
  expect(mocks.uploadPhoto).not.toHaveBeenCalled();
  expect(mocks.readPetTraits).not.toHaveBeenCalled();
  expect(mocks.savePet).toHaveBeenCalledWith(
    expect.objectContaining({
      breed: "Aspin",
      isMixedBreed: true,
      photoPath: null,
      traits: expect.objectContaining({
        figure: AVATAR_FIGURES.slender,
        ears: AVATAR_EARS.dog.hound,
        customSkin: { bandana: true, charm: "none", recoveryCone: false },
      }),
    }),
  );
  // It walks the whole flow, which is slow while the full suite runs.
}, 15_000);
