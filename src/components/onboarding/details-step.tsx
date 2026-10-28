"use client";

import { CircleAlert } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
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

import { StepScreen } from "./step-screen";

const INPUT =
  "h-12 rounded-xl border-2 border-input bg-card px-4 font-normal outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube";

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
    <label className="flex flex-col gap-2 font-extrabold">
      {label}
      {children}
    </label>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2">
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
}: {
  name: string;
  species: Species;
  details: PetDetailsForm;
  onChange: (changes: Partial<PetDetailsForm>) => void;
  onBack: () => void;
  onContinue: () => void;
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
    <StepScreen mood="results" title={`About ${name}`}>
      <form className="mt-6 flex flex-col gap-6" onSubmit={submit}>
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
          <p className="text-muted-foreground">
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
                className={INPUT}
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
                onChange={(event) => onChange({ birthday: event.target.value })}
                required
                className={INPUT}
              />
            </Field>
          )}
          {details.birthdayKnown === false && (
            <fieldset className="flex flex-col gap-2">
              <legend className="font-extrabold">About how old?</legend>
              <p className="text-muted-foreground">A guess is fine.</p>
              <div className="flex gap-3">
                <Field label="Years">
                  <input
                    inputMode="numeric"
                    value={details.ageYears}
                    onChange={(event) =>
                      onChange({ ageYears: event.target.value })
                    }
                    maxLength={2}
                    className={`${INPUT} w-24`}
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
                    className={`${INPUT} w-24`}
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

        <div className="flex flex-col gap-2">
          <Field label="Weight in kg">
            <input
              inputMode="decimal"
              value={details.weight}
              onChange={(event) => onChange({ weight: event.target.value })}
              maxLength={6}
              aria-describedby={weightHint}
              className={`${INPUT} w-32`}
            />
          </Field>
          <p id={weightHint} className="text-muted-foreground">
            Optional. The weight from your vet&apos;s last visit is best.
          </p>
          {weightProblem && (
            <Problem>Enter the weight in kilograms, like 4.5.</Problem>
          )}
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="secondary" size="lg" onClick={onBack}>
            Back
          </Button>
          <Button type="submit" size="lg" className="flex-1" disabled={!ready}>
            Continue
          </Button>
        </div>
      </form>
    </StepScreen>
  );
}
