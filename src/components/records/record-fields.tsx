"use client";

import { CircleAlert, Stethoscope, Syringe, Worm } from "lucide-react";
import { useId, type ReactNode } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { ChoicePills } from "@/components/ui/choice-pills";
import {
  FIELD,
  FIELD_HINT,
  FIELD_LABEL,
  LAMBING_FIELD,
} from "@/components/ui/field";
import { OptionCard, OptionList } from "@/components/ui/option-card";
import {
  RECORD_NAME_SUGGESTIONS,
  recordFormProblems,
  type RecordForm,
} from "@/lib/records/form";
import type { Species } from "@/lib/types/common";
import type { RecordKind } from "@/lib/types/records";

const KIND_OPTIONS = [
  { value: "vaccine", label: "Vaccine" },
  { value: "deworming", label: "Deworming" },
  { value: "vet_visit", label: "Vet visit" },
] as const;

/** The new look's kind tiles each carry an icon. */
const KIND_ICONS = {
  vaccine: Syringe,
  deworming: Worm,
  vet_visit: Stethoscope,
} as const;

const LABELS: Record<
  RecordKind,
  { name: string; givenOn: string; nextDueOn: string }
> = {
  vaccine: {
    name: "Vaccine name",
    givenOn: "Date given",
    nextDueOn: "Next due",
  },
  deworming: {
    name: "Name on the card",
    givenOn: "Date given",
    nextDueOn: "Next due",
  },
  vet_visit: {
    name: "What was the visit for?",
    givenOn: "Date of the visit",
    nextDueOn: "Next visit",
  },
};

/** A message under a field, with an icon so it never relies on color. */
export function FieldProblem({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p id={id} role="alert" className="flex gap-2 font-semibold text-ink">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

/**
 * One record's fields: the kind, the name as written on the card (with
 * common names suggested), the date given and an optional next due date.
 * Used by the record form and by each line of a scanned card.
 */
export function RecordFields({
  form,
  onChange,
  species,
  today,
}: {
  form: RecordForm;
  onChange: (changes: Partial<RecordForm>) => void;
  species: Species;
  /** Today's date in Manila, "YYYY-MM-DD"; the latest date given. */
  today: string;
}) {
  const id = useId();
  const problems = recordFormProblems(form, today);
  const labels = LABELS[form.kind ?? "vaccine"];
  const givenOnProblem = `${id}-given-on`;
  const nextDueProblem = `${id}-next-due`;
  const hint = `${id}-hint`;
  const lambing = useLambing() !== null;
  const field = lambing ? LAMBING_FIELD : FIELD;

  return (
    <>
      {lambing ? (
        <OptionList legend="What kind of record?">
          <div className="grid grid-cols-3 gap-2.5">
            {KIND_OPTIONS.map((option) => {
              const Icon = KIND_ICONS[option.value];
              return (
                <OptionCard
                  key={option.value}
                  type="radio"
                  layout="small-tile"
                  name={`${id}-kind`}
                  value={option.value}
                  checked={form.kind === option.value}
                  onChange={() => onChange({ kind: option.value })}
                  label={option.label}
                  media={
                    // Picked, the tile's tint is the icon's ground.
                    <span className="flex size-10 items-center justify-center rounded-xl bg-paper text-ink group-has-checked/option:bg-transparent group-has-checked/option:text-ube">
                      <Icon className="size-5" strokeWidth={2.2} />
                    </span>
                  }
                />
              );
            })}
          </div>
        </OptionList>
      ) : (
        <ChoicePills
          legend="What kind of record?"
          name={`${id}-kind`}
          options={KIND_OPTIONS}
          value={form.kind}
          onChange={(kind) => onChange({ kind })}
        />
      )}

      {form.kind && (
        <>
          <div>
            <label htmlFor={`${id}-name`} className={FIELD_LABEL}>
              {labels.name}
            </label>
            <input
              id={`${id}-name`}
              value={form.name}
              onChange={(event) => onChange({ name: event.target.value })}
              list={`${id}-names`}
              maxLength={80}
              autoComplete="off"
              required
              className={field}
            />
            <datalist id={`${id}-names`}>
              {RECORD_NAME_SUGGESTIONS[species][form.kind].map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          {/* The two dates sit side by side once there's room (always, in
              the new look, with one hint under both). */}
          <div
            className={
              lambing
                ? "grid grid-cols-2 gap-3"
                : "grid gap-6 sm:grid-cols-2 sm:gap-4"
            }
          >
            <div className="flex flex-col gap-2">
              <div>
                <label htmlFor={`${id}-given`} className={FIELD_LABEL}>
                  {labels.givenOn}
                </label>
                <input
                  id={`${id}-given`}
                  type="date"
                  value={form.givenOn}
                  max={today}
                  onChange={(event) =>
                    onChange({ givenOn: event.target.value })
                  }
                  required
                  aria-invalid={problems.givenOn ? true : undefined}
                  aria-describedby={
                    problems.givenOn ? givenOnProblem : undefined
                  }
                  className={field}
                />
              </div>
              {problems.givenOn && (
                <FieldProblem id={givenOnProblem}>
                  {problems.givenOn}
                </FieldProblem>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <div>
                <label htmlFor={`${id}-next`} className={FIELD_LABEL}>
                  {labels.nextDueOn} (optional)
                </label>
                <input
                  id={`${id}-next`}
                  type="date"
                  value={form.nextDueOn}
                  min={form.givenOn || undefined}
                  onChange={(event) =>
                    onChange({ nextDueOn: event.target.value })
                  }
                  aria-invalid={problems.nextDueOn ? true : undefined}
                  aria-describedby={
                    problems.nextDueOn ? `${hint} ${nextDueProblem}` : hint
                  }
                  className={field}
                />
                {!lambing && (
                  <span id={hint} className={FIELD_HINT}>
                    Copy it from the card, or ask your vet.
                  </span>
                )}
              </div>
              {problems.nextDueOn && (
                <FieldProblem id={nextDueProblem}>
                  {problems.nextDueOn}
                </FieldProblem>
              )}
            </div>
          </div>
          {lambing && (
            // Reminders go out 7 days before and on the day (DAYS_BEFORE).
            <p id={hint} className="-mt-3 text-[14px] font-semibold text-muted">
              We&apos;ll remind you a week before the next due date, and on the
              day.
            </p>
          )}
        </>
      )}
    </>
  );
}
