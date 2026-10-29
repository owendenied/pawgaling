"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";

import { saveRecord } from "@/app/(app)/records/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { manilaDay } from "@/lib/format/dates";
import {
  recordFromForm,
  type RecordForm as RecordFormValues,
} from "@/lib/records/form";
import type { Species } from "@/lib/types/common";

import { FieldProblem, RecordFields } from "./record-fields";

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
  const fields = recordFromForm(form, today);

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
      <RecordFields
        form={form}
        onChange={change}
        species={species}
        today={today}
      />

      {problem && <FieldProblem>{problem}</FieldProblem>}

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
