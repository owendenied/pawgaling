"use client";

import { Info, Plus, X } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  emptyRecordForm,
  recordFromForm,
  type RecordForm,
} from "@/lib/records/form";
import type { Species } from "@/lib/types/common";
import type { RecordFields as RecordFieldValues } from "@/lib/types/records";

import { FieldProblem, RecordFields } from "./record-fields";

export interface ScannedLine {
  /** Stable while lines are added and removed. */
  key: number;
  form: RecordForm;
  /** The card's date given couldn't be read, so the owner types it. */
  dateUnread: boolean;
}

/**
 * The records the lines make, once every line is complete; null while
 * any line still needs something. The flow's Save button reads this.
 */
export function completeRecords(
  lines: readonly ScannedLine[],
  today: string,
): RecordFieldValues[] | null {
  const records = lines.map((line) => recordFromForm(line.form, today));
  const complete = records.filter((record) => record !== null);
  return lines.length > 0 && complete.length === lines.length ? complete : null;
}

/**
 * The review step of a card scan: every line the AI read, each fully
 * editable, plus a way to remove lines or add one it missed. Nothing is
 * saved until every line is complete and the owner taps Save, which
 * lives in the flow's bottom bar and submits this form by its `id`.
 */
export function ScannedLines({
  id,
  lines,
  onLinesChange,
  partlyUnreadable,
  species,
  today,
  problem,
  onSave,
}: {
  /** The form's id, for the Save button outside it. */
  id: string;
  lines: readonly ScannedLine[];
  onLinesChange: (lines: ScannedLine[]) => void;
  partlyUnreadable: boolean;
  species: Species;
  today: string;
  problem: string | null;
  onSave: (records: RecordFieldValues[]) => void;
}) {
  const nextKey = Math.max(-1, ...lines.map((line) => line.key)) + 1;

  function change(key: number, changes: Partial<RecordForm>) {
    onLinesChange(
      lines.map((line) =>
        line.key === key
          ? { ...line, form: { ...line.form, ...changes } }
          : line,
      ),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const records = completeRecords(lines, today);
    if (records) onSave(records);
  }

  return (
    <form id={id} className="flex flex-col gap-6" onSubmit={submit}>
      <div className="flex gap-3 rounded-2xl bg-sky-tint p-4 text-ink">
        <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-sky-ink" />
        <div className="flex flex-col gap-2 font-semibold">
          <p>
            <span className="font-extrabold">Read by AI from your photo.</span>{" "}
            Handwriting is easy to misread, so check each line against the card
            before saving.
          </p>
          {partlyUnreadable && (
            <p>
              Some of the card couldn&apos;t be read. Add anything missing with
              Add a line.
            </p>
          )}
        </div>
      </div>

      {lines.length === 0 && (
        <p className="type-body">
          No lines left. Add one, or use another photo.
        </p>
      )}
      <ol className="flex flex-col gap-4">
        {lines.map((line, index) => (
          <li key={line.key}>
            <div
              role="group"
              aria-labelledby={`line-${line.key}`}
              className="flex flex-col gap-5 rounded-card border-2 border-line bg-snow p-4 md:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id={`line-${line.key}`} className="type-section text-ink">
                  Line {index + 1}
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="-mr-2 text-muted"
                  onClick={() =>
                    onLinesChange(
                      lines.filter((other) => other.key !== line.key),
                    )
                  }
                >
                  <X aria-hidden />
                  Remove
                  <span className="sr-only"> line {index + 1}</span>
                </Button>
              </div>
              {line.dateUnread && line.form.givenOn === "" && (
                <p className="flex gap-2 font-semibold text-ink">
                  <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
                  We couldn&apos;t read the date. Type it from the card.
                </p>
              )}
              <RecordFields
                form={line.form}
                onChange={(changes) => change(line.key, changes)}
                species={species}
                today={today}
              />
            </div>
          </li>
        ))}
      </ol>

      <Button
        type="button"
        variant="secondary"
        className="self-start"
        onClick={() =>
          onLinesChange([
            ...lines,
            { key: nextKey, form: emptyRecordForm(), dateUnread: false },
          ])
        }
      >
        <Plus aria-hidden />
        Add a line
      </Button>

      {problem && <FieldProblem>{problem}</FieldProblem>}
    </form>
  );
}
