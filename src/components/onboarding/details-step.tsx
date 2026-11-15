"use client";

import { CircleAlert } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { FIELD, FIELD_HINT, FIELD_LABEL } from "@/components/ui/field";
import { manilaDay } from "@/lib/format/dates";
import {
  COMMON_BREEDS,
  LOCAL_BREED,
  parseAge,
  parseWeight,
  petDetailsFromForm,
  type PetDetailsForm,
} from "@/lib/pets/details";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

const SEX_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "unknown", label: "Not sure" },
] as const;

const BIRTHDAY_OPTIONS = [
  { value: "known", label: "I know it" },
  { value: "estimate", label: "Not sure" },
] as const;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={FIELD_LABEL}>{label}</span>
      {children}
    </label>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 font-semibold text-ink">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

/**
 * Breed, birthday or rough age, sex and weight. Triage uses them, and
 * Aspins and Puspins are saved as mixed breeds, so no breed-specific
 * risks are assumed for them.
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
  const weightHint = useId();
  const local = LOCAL_BREED[species];
  const ready = petDetailsFromForm(details, species, today) !== null;
  // Only the typed fields can hold something the form can't use.
  const ageProblem =
    details.birthdayKnown === false &&
    (details.ageYears.trim() !== "" || details.ageMonths.trim() !== "") &&
    parseAge(details.ageYears, details.ageMonths) === null;
  const weightProblem = parseWeight(details.weight) === undefined;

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
          className="flex flex-col gap-7"
          onSubmit={submit}
          noValidate
        >
          <div className="flex flex-col gap-3">
            <ChoicePills
              legend="Breed"
              name="breed-kind"
              options={[
                { value: "local", label: local },
                { value: "mixed", label: "Another mix" },
                { value: "purebred", label: "A specific breed" },
              ]}
              value={details.breedKind}
              onChange={(breedKind) => onChange({ breedKind })}
            />
            <p className="type-caption text-muted">
              {species === "dog"
                ? "Aspin means asong Pinoy, the Filipino mixed-breed dog."
                : "Puspin means pusang Pinoy, the Filipino mixed-breed cat."}
            </p>
            {details.breedKind === "purebred" && (
              <Field label="Which breed?">
                <input
                  value={details.breedName}
                  onChange={(event) =>
                    onChange({ breedName: event.target.value })
                  }
                  list="breed-suggestions"
                  maxLength={60}
                  autoComplete="off"
                  required
                  className={FIELD}
                />
                <datalist id="breed-suggestions">
                  {COMMON_BREEDS[species].map((breed) => (
                    <option key={breed} value={breed} />
                  ))}
                </datalist>
              </Field>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <ChoicePills
              legend={`${name}'s birthday`}
              name="birthday-known"
              options={BIRTHDAY_OPTIONS}
              value={
                details.birthdayKnown === null
                  ? null
                  : details.birthdayKnown
                    ? "known"
                    : "estimate"
              }
              onChange={(choice) =>
                onChange({ birthdayKnown: choice === "known" })
              }
            />
            {details.birthdayKnown === true && (
              <Field label="Birthday">
                <input
                  type="date"
                  value={details.birthday}
                  max={today}
                  onChange={(event) =>
                    onChange({ birthday: event.target.value })
                  }
                  required
                  className={FIELD}
                />
              </Field>
            )}
            {details.birthdayKnown === false && (
              <fieldset className="flex flex-col gap-2">
                <legend className="font-extrabold">About how old?</legend>
                <p className="type-caption text-muted">A guess is fine.</p>
                <div className="flex gap-3">
                  <Field label="Years">
                    <input
                      inputMode="numeric"
                      value={details.ageYears}
                      onChange={(event) =>
                        onChange({ ageYears: event.target.value })
                      }
                      maxLength={2}
                      className={cn(FIELD, "w-24")}
                    />
                  </Field>
                  <Field label="Months">
                    <input
                      inputMode="numeric"
                      value={details.ageMonths}
                      onChange={(event) =>
                        onChange({ ageMonths: event.target.value })
                      }
                      maxLength={2}
                      className={cn(FIELD, "w-24")}
                    />
                  </Field>
                </div>
                {ageProblem && (
                  <Problem>
                    Use whole numbers: years, then 0 to 11 months.
                  </Problem>
                )}
              </fieldset>
            )}
          </div>

          <ChoicePills
            legend="Sex"
            name="sex"
            options={SEX_OPTIONS}
            value={details.sex}
            onChange={(sex) => onChange({ sex })}
          />

          <div className="flex flex-col">
            <Field label="Weight in kg">
              <input
                inputMode="decimal"
                value={details.weight}
                onChange={(event) => onChange({ weight: event.target.value })}
                maxLength={6}
                aria-describedby={weightHint}
                className={cn(FIELD, "w-32")}
              />
            </Field>
            <p id={weightHint} className={FIELD_HINT}>
              Optional. The weight from your vet&apos;s last visit is best.
            </p>
            {weightProblem && (
              <div className="mt-3">
                <Problem>Enter the weight in kilograms, like 4.5.</Problem>
              </div>
            )}
          </div>
        </form>
      </FlowQuestion>
      <StepFooter>
        <Button
          variant="secondary"
          size="lg"
          className={FOOTER_BUTTON}
          onClick={onBack}
        >
          Back
        </Button>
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
