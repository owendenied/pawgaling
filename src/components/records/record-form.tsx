"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition, type FormEvent } from "react";

import { saveRecord } from "@/app/(app)/records/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { manilaDay } from "@/lib/format/dates";
import {
  RECORD_NAME_SUGGESTIONS,
  recordFormProblems,
  recordFromForm,
  type RecordForm as RecordFormValues,
} from "@/lib/records/form";
import type { Species } from "@/lib/types/common";
import type { RecordKind } from "@/lib/types/records";

const INPUT =
  "h-12 rounded-xl border-2 border-input bg-card px-4 font-normal outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube";

const KIND_OPTIONS = [
  { value: "vaccine", label: "Vaccine" },
  { value: "deworming", label: "Deworming" },
  { value: "vet_visit", label: "Vet visit" },
] as const;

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

function Problem({ id, children }: { id?: string; children: string }) {
  return (
    <p id={id} role="alert" className="flex gap-2">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

/**
 * Adds or edits one vaccine, deworming or vet visit record. Names are
 * typed exactly as on the card, with common ones suggested. In the demo
 * the form works but saving only explains that nothing is saved.
 */
export function RecordForm({
  petId,
  species,
  recordId,
  initial,
  saving,
}: {
  petId: string;
  species: Species;
  /** Null to add a new record. */
  recordId: string | null;
  initial: RecordFormValues;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
}) {
  const [form, setForm] = useState(initial);
  // Fixed when the form opens, so the date fields' limits stay put.
  const [today] = useState(() => manilaDay(new Date()));
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = { givenOn: useId(), nextDueOn: useId(), hint: useId() };
  const fields = recordFromForm(form, today);
  const problems = recordFormProblems(form, today);
  const labels = LABELS[form.kind ?? "vaccine"];

  function change(changes: Partial<RecordFormValues>) {
    setForm((current) => ({ ...current, ...changes }));
    setProblem(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!fields) return;
    if (!saving) {
      setProblem(
        "This is the demo, so nothing is saved. Create an account to keep your pet's records.",
      );
      return;
    }
    startTransition(async () => {
      const result = await saveRecord({ petId, recordId, fields });
      // Success redirects to Records; only an error comes back.
      if (result) setProblem(result.error);
    });
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={submit}>
      <ChoicePills
        legend="What kind of record?"
        name="record-kind"
        options={KIND_OPTIONS}
        value={form.kind}
        onChange={(kind) => change({ kind })}
      />

      {form.kind && (
        <>
          <label className="flex flex-col gap-2 font-extrabold">
            {labels.name}
            <input
              value={form.name}
              onChange={(event) => change({ name: event.target.value })}
              list="record-name-suggestions"
              maxLength={80}
              autoComplete="off"
              required
              className={INPUT}
            />
            <datalist id="record-name-suggestions">
              {RECORD_NAME_SUGGESTIONS[species][form.kind].map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-2 font-extrabold">
              {labels.givenOn}
              <input
                type="date"
                value={form.givenOn}
                max={today}
                onChange={(event) => change({ givenOn: event.target.value })}
                required
                aria-describedby={problems.givenOn ? ids.givenOn : undefined}
                className={INPUT}
              />
            </label>
            {problems.givenOn && (
              <Problem id={ids.givenOn}>{problems.givenOn}</Problem>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-2 font-extrabold">
              {labels.nextDueOn} (optional)
              <input
                type="date"
                value={form.nextDueOn}
                min={form.givenOn || undefined}
                onChange={(event) => change({ nextDueOn: event.target.value })}
                aria-describedby={
                  problems.nextDueOn ? `${ids.hint} ${ids.nextDueOn}` : ids.hint
                }
                className={INPUT}
              />
            </label>
            <p id={ids.hint} className="text-muted-foreground">
              Copy it from the card, or ask your vet.
            </p>
            {problems.nextDueOn && (
              <Problem id={ids.nextDueOn}>{problems.nextDueOn}</Problem>
            )}
          </div>
        </>
      )}

      {problem && <Problem>{problem}</Problem>}

      <div className="flex gap-3">
        <Link
          href={`/records?pet=${petId}`}
          className={buttonVariants({ variant: "secondary", size: "lg" })}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          size="lg"
          className="flex-1"
          disabled={!fields || pending}
        >
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
