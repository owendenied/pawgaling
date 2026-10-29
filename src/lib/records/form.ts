import type { Species } from "@/lib/types/common";
import {
  recordFieldsSchema,
  type HealthRecord,
  type RecordFields,
  type RecordKind,
} from "@/lib/types/records";

/** What the record form holds, as typed. Dates are "YYYY-MM-DD" or "". */
export interface RecordForm {
  kind: RecordKind | null;
  name: string;
  givenOn: string;
  nextDueOn: string;
}

/**
 * A blank form, or one already set to a kind (from "Add a vaccine").
 *
 * @param kind - The kind to start with, if any.
 * @returns The form.
 */
export function emptyRecordForm(kind: RecordKind | null = null): RecordForm {
  return { kind, name: "", givenOn: "", nextDueOn: "" };
}

/**
 * The form for editing a saved record.
 *
 * @param record - The record.
 * @returns The form, filled in.
 */
export function recordFormFrom(record: HealthRecord): RecordForm {
  return {
    kind: record.kind,
    name: record.name,
    givenOn: record.givenOn,
    nextDueOn: record.nextDueOn ?? "",
  };
}

/**
 * Names to suggest in the name field, as Philippine clinics usually
 * write them. Owners can type anything else, exactly as on their card.
 */
export const RECORD_NAME_SUGGESTIONS: Record<
  Species,
  Record<RecordKind, readonly string[]>
> = {
  dog: {
    vaccine: [
      "5-in-1 (DHPPiL)",
      "6-in-1",
      "8-in-1",
      "Anti-rabies",
      "Kennel cough",
      "Corona",
    ],
    deworming: ["Deworming"],
    vet_visit: ["Yearly wellness visit", "Check-up", "Follow-up visit"],
  },
  cat: {
    vaccine: ["FVRCP (3-in-1)", "4-in-1", "Anti-rabies", "FeLV"],
    deworming: ["Deworming"],
    vet_visit: ["Yearly wellness visit", "Check-up", "Follow-up visit"],
  },
};

export interface RecordFormProblems {
  givenOn?: string;
  nextDueOn?: string;
}

/**
 * What's wrong with the dates typed so far, to show next to the fields.
 * Empty fields aren't problems yet; the Save button just waits for them.
 *
 * @param form - The form.
 * @param today - Today's date in Manila, "YYYY-MM-DD".
 * @returns A message per field that needs fixing.
 */
export function recordFormProblems(
  form: RecordForm,
  today: string,
): RecordFormProblems {
  const problems: RecordFormProblems = {};
  if (form.givenOn > today) {
    problems.givenOn = "This date is in the future. Use the date it was given.";
  }
  if (
    form.nextDueOn !== "" &&
    form.givenOn !== "" &&
    form.nextDueOn < form.givenOn
  ) {
    problems.nextDueOn = "Next due can't be before the date given.";
  }
  return problems;
}

/**
 * Checks the form and turns it into the record's fields. The server
 * checks the same rules again.
 *
 * @param form - The form.
 * @param today - Today's date in Manila, "YYYY-MM-DD".
 * @returns The fields, or null while something is missing or wrong.
 */
export function recordFromForm(
  form: RecordForm,
  today: string,
): RecordFields | null {
  const problems = recordFormProblems(form, today);
  if (problems.givenOn || problems.nextDueOn) return null;
  const parsed = recordFieldsSchema.safeParse({
    kind: form.kind,
    name: form.name.trim().slice(0, 80),
    givenOn: form.givenOn,
    nextDueOn: form.nextDueOn === "" ? null : form.nextDueOn,
  });
  return parsed.success ? parsed.data : null;
}
