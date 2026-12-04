"use client";

import { useState, type FormEvent } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { PetDetailsFields } from "@/components/pets/pet-details-fields";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { manilaDay } from "@/lib/format/dates";
import { petDetailsFromForm, type PetDetailsForm } from "@/lib/pets/details";
import type { Species } from "@/lib/types/common";

import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

/**
 * Breed, birthday or rough age, sex and weight. Triage uses them, and
 * Aspins and Puspins are saved as mixed breeds, so no breed-specific
 * risks are assumed for them. The fields are shared with Settings'
 * "Edit details".
 */
export function DetailsStep({
  name,
  species,
  details,
  onChange,
  onBack,
  onContinue,
  focusOnMount = true,
}: {
  name: string;
  species: Species;
  details: PetDetailsForm;
  onChange: (changes: Partial<PetDetailsForm>) => void;
  onBack: () => void;
  onContinue: () => void;
  focusOnMount?: boolean;
}) {
  // Fixed when the step opens, so the date field's limit stays put.
  const [today] = useState(() => manilaDay(new Date()));
  const ready = petDetailsFromForm(details, species, today) !== null;
  // The new look goes back with the header's chevron.
  const lambing = useLambing() !== null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (ready) onContinue();
  }

  return (
    <>
      <FlowQuestion
        stepKey="details"
        title={`About ${name}`}
        focusOnMount={focusOnMount}
      >
        <form
          id="details-step"
          className={
            lambing ? "-mt-1 flex flex-col gap-[22px]" : "flex flex-col gap-7"
          }
          onSubmit={submit}
          noValidate
        >
          <PetDetailsFields
            name={name}
            species={species}
            details={details}
            today={today}
            onChange={onChange}
          />
        </form>
      </FlowQuestion>
      <StepFooter>
        {!lambing && (
          <Button
            variant="secondary"
            size="lg"
            className={FOOTER_BUTTON}
            onClick={onBack}
          >
            Back
          </Button>
        )}
        {/* The footer sits outside the form (in the shell's bottom bar),
            so the button joins it by id. */}
        <Button
          type="submit"
          form="details-step"
          size="lg"
          className={FOOTER_PRIMARY}
          disabled={!ready}
        >
          Continue
        </Button>
      </StepFooter>
    </>
  );
}
