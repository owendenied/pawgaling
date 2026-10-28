import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { EMPTY_PET_DETAILS, type PetDetailsForm } from "@/lib/pets/details";
import type { Species } from "@/lib/types/common";

import { DetailsStep } from "./details-step";

function Harness({
  species = "dog",
  onContinue = () => {},
}: {
  species?: Species;
  onContinue?: () => void;
}) {
  const [details, setDetails] = useState<PetDetailsForm>(EMPTY_PET_DETAILS);
  return (
    <DetailsStep
      name="Kape"
      species={species}
      details={details}
      onChange={(changes) =>
        setDetails((current) => ({ ...current, ...changes }))
      }
      onBack={() => {}}
      onContinue={onContinue}
    />
  );
}

it("offers Aspin for dogs and Puspin for cats", () => {
  const { unmount } = render(<Harness />);
  expect(screen.getByLabelText("Aspin")).toBeDefined();
  expect(screen.getByText(/asong Pinoy/)).toBeDefined();
  unmount();
  render(<Harness species="cat" />);
  expect(screen.getByLabelText("Puspin")).toBeDefined();
});

it("continues once breed, age and sex are set", () => {
  const onContinue = vi.fn();
  render(<Harness onContinue={onContinue} />);
  const next = screen.getByRole("button", { name: "Continue" });

  fireEvent.click(screen.getByLabelText("A specific breed"));
  fireEvent.click(
    screen.getByLabelText("Not sure", { selector: "[name=birthday-known]" }),
  );
  fireEvent.change(screen.getByLabelText("Years"), { target: { value: "2" } });
  fireEvent.click(screen.getByLabelText("Male"));
  // A specific breed needs its name.
  expect(next.hasAttribute("disabled")).toBe(true);

  fireEvent.change(screen.getByLabelText("Which breed?"), {
    target: { value: "Shih Tzu" },
  });
  expect(next.hasAttribute("disabled")).toBe(false);
  fireEvent.click(next);
  expect(onContinue).toHaveBeenCalledOnce();
});

it("explains an age or weight it can't use", () => {
  render(<Harness />);
  fireEvent.click(
    screen.getByLabelText("Not sure", { selector: "[name=birthday-known]" }),
  );
  fireEvent.change(screen.getByLabelText("Months"), {
    target: { value: "14" },
  });
  expect(screen.getByRole("alert").textContent).toMatch(/0 to 11 months/);

  fireEvent.change(screen.getByLabelText("Months"), { target: { value: "3" } });
  fireEvent.change(screen.getByLabelText("Weight in kg"), {
    target: { value: "heavy" },
  });
  expect(screen.getByRole("alert").textContent).toMatch(/like 4.5/);
});
