"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";

import { saveRecord } from "@/app/(app)/records/actions";
import { PawLoader } from "@/components/design/paw-loader";
import { useLambing } from "@/components/lambing/look-context";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { manilaDay } from "@/lib/format/dates";
import {
  recordFromForm,
  type RecordForm as RecordFormValues,
} from "@/lib/records/form";
import type { Species } from "@/lib/types/common";

import { FieldProblem, RecordFields } from "./record-fields";

const FORM_ID = "record-form";

/**
 * Adds or edits one vaccine, deworming or vet visit record, as a single
 * flow screen: the close button leaves for Records (asking first once
 * something has changed), the fields sit in the centred column and Save
 * is in the bottom bar. Names are typed exactly as on the card, with
 * common ones suggested. In the demo the form works but saving only
 * explains that nothing is saved.
 */
export function RecordForm({
  petId,
  species,
  recordId,
  initial,
  saving,
  title,
  description,
  after,
}: {
  petId: string;
  species: Species;
  /** Null to add a new record. */
  recordId: string | null;
  initial: RecordFormValues;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  title: string;
  description?: string;
  /** Anything under the form, such as the delete section. */
  after?: ReactNode;
}) {
  const [form, setForm] = useState(initial);
  const [touched, setTouched] = useState(false);
  // Fixed when the form opens, so the date fields' limits stay put.
  const [today] = useState(() => manilaDay(new Date()));
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fields = recordFromForm(form, today);
  const lambing = useLambing() !== null;

  function change(changes: Partial<RecordFormValues>) {
    setForm((current) => ({ ...current, ...changes }));
    setTouched(true);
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
    <FlowShell
      petId={petId}
      closeHref={`/records?pet=${petId}`}
      closeLabel="Close the record"
      confirmClose={
        touched
          ? {
              title: "Leave without saving?",
              description: "What you've typed here won't be kept.",
            }
          : undefined
      }
      footer={
        <Button
          type="submit"
          form={FORM_ID}
          size="lg"
          disabled={!fields || pending}
          aria-label={pending ? "Saving" : undefined}
        >
          {pending ? (
            <PawLoader tone="white" label="Saving" />
          ) : lambing ? (
            "Save the record"
          ) : (
            "Save"
          )}
        </Button>
      }
    >
      {/* The new look names the pet in the header, so no intro line. */}
      <FlowQuestion
        stepKey="record"
        title={title}
        description={lambing ? undefined : description}
      >
        <form id={FORM_ID} className="flex flex-col gap-6" onSubmit={submit}>
          <RecordFields
            form={form}
            onChange={change}
            species={species}
            today={today}
          />
          {problem && <FieldProblem>{problem}</FieldProblem>}
        </form>
        {after}
      </FlowQuestion>
    </FlowShell>
  );
}
