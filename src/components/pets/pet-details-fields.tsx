"use client";

import { CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { ChoicePills } from "@/components/ui/choice-pills";
import {
  FIELD,
  FIELD_HINT,
  FIELD_LABEL,
  LAMBING_FIELD,
} from "@/components/ui/field";
import {
  COMMON_BREEDS,
  LOCAL_BREED,
  parseAge,
  parseWeight,
  type PetDetailsForm,
} from "@/lib/pets/details";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

const SEX_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "unknown", label: "Not sure" },
] as const;

const BIRTHDAY_OPTIONS = [
  { value: "known", label: "I know it" },
  { value: "estimate", label: "Not sure" },
] as const;

/** A labelled text field. */
export function Field({
  label,
  hideLabel = false,
  children,
}: {
  label: string;
  /** Read out but not shown, where a heading above already says it. */
  hideLabel?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={hideLabel ? "sr-only" : FIELD_LABEL}>{label}</span>
      {children}
    </label>
  );
}

/** A problem with what was typed, in ink with an icon (never red). */
export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 font-semibold text-ink">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

/**
 * Breed, birthday or rough age, sex and weight: the fields onboarding's
 * details step and Settings' "Edit details" share, so both check a pet
 * the same way (`petDetailsFromForm`). Aspins and Puspins are saved as
 * mixed breeds, so no breed-specific risks are assumed for them.
 */
export function PetDetailsFields({
  name,
  species,
  details,
  today,
  onChange,
}: {
  name: string;
  species: Species;
  details: PetDetailsForm;
  /** Today in Manila, YYYY-MM-DD: the latest birthday allowed. */
  today: string;
  onChange: (changes: Partial<PetDetailsForm>) => void;
}) {
  const weightHint = useId();
  const breedList = useId();
  const lambing = useLambing() !== null;
  const field = lambing ? LAMBING_FIELD : FIELD;
  const local = LOCAL_BREED[species];
  // Only the typed fields can hold something the form can't use.
  const ageProblem =
    details.birthdayKnown === false &&
    (details.ageYears.trim() !== "" || details.ageMonths.trim() !== "") &&
    parseAge(details.ageYears, details.ageMonths) === null;
  const weightProblem = parseWeight(details.weight) === undefined;

  return (
    <>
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
              onChange={(event) => onChange({ breedName: event.target.value })}
              list={breedList}
              maxLength={60}
              autoComplete="off"
              required
              className={field}
            />
            <datalist id={breedList}>
              {COMMON_BREEDS[species].map((breed) => (
                <option key={breed} value={breed} />
              ))}
            </datalist>
          </Field>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <ChoicePills
          // The new look's heading already names the pet.
          legend={lambing ? "Birthday" : `${name}'s birthday`}
          name="birthday-known"
          segmented
          options={BIRTHDAY_OPTIONS}
          value={
            details.birthdayKnown === null
              ? null
              : details.birthdayKnown
                ? "known"
                : "estimate"
          }
          onChange={(choice) => onChange({ birthdayKnown: choice === "known" })}
        />
        {details.birthdayKnown === true && (
          <Field label="Birthday" hideLabel={lambing}>
            <input
              type="date"
              value={details.birthday}
              max={today}
              onChange={(event) => onChange({ birthday: event.target.value })}
              required
              className={field}
            />
          </Field>
        )}
        {details.birthdayKnown === false && (
          <fieldset className="flex flex-col gap-2">
            {/* The new look shows the two boxes under "Not sure" and
                leaves the question to screen readers. */}
            <legend className={lambing ? "sr-only" : "font-extrabold"}>
              About how old?{lambing && " A guess is fine."}
            </legend>
            {!lambing && (
              <p className="type-caption text-muted">A guess is fine.</p>
            )}
            <div className={lambing ? "grid grid-cols-2 gap-3" : "flex gap-3"}>
              <Field label="Years">
                <input
                  inputMode="numeric"
                  value={details.ageYears}
                  onChange={(event) =>
                    onChange({ ageYears: event.target.value })
                  }
                  maxLength={2}
                  className={lambing ? field : cn(FIELD, "w-24")}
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
                  className={lambing ? field : cn(FIELD, "w-24")}
                />
              </Field>
            </div>
            {ageProblem && (
              <Problem>Use whole numbers: years, then 0 to 11 months.</Problem>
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
            className={cn(field, lambing ? "max-w-[180px]" : "w-32")}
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
    </>
  );
}
