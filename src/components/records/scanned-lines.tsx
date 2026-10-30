"use client";

import { Info, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";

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
 * The confirm step of a card scan: every line the AI read, each fully
 * editable, plus a way to remove lines or add one it missed. Nothing is
 * saved until every line is complete and the owner taps Save.
 */
export function ScannedLines({
  initial,
  partlyUnreadable,
  species,
  today,
  saving,
  problem,
  onSave,
  onStartOver,
}: {
  initial: readonly ScannedLine[];
  partlyUnreadable: boolean;
  species: Species;
  today: string;
  /** True while the save is under way. */
  saving: boolean;
  problem: string | null;
  onSave: (records: RecordFieldValues[]) => void;
  onStartOver: () => void;
}) {
  const [lines, setLines] = useState<ScannedLine[]>(() => [...initial]);
  const [nextKey, setNextKey] = useState(initial.length);
  const records = lines.map((line) => recordFromForm(line.form, today));
  const complete = records.filter((record) => record !== null);
  const ready = lines.length > 0 && complete.length === lines.length;

  function change(key: number, changes: Partial<RecordForm>) {
    setLines((current) =>
      current.map((line) =>
        line.key === key
          ? { ...line, form: { ...line.form, ...changes } }
          : line,
      ),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (ready) onSave(complete);
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={submit}>
      <div className="flex gap-3 rounded-2xl bg-secondary p-4">
        <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="flex flex-col gap-2">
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
        <p className="text-muted-foreground">
          No lines left. Add one, or use another photo.
        </p>
      )}
      <ol className="flex flex-col gap-4">
        {lines.map((line, index) => (
          <li key={line.key}>
            <div
              role="group"
              aria-labelledby={`line-${line.key}`}
              className="flex flex-col gap-5 rounded-3xl border-2 border-border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 id={`line-${line.key}`} className="text-lg font-extrabold">
                  Line {index + 1}
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setLines((current) =>
                      current.filter((other) => other.key !== line.key),
                    )
                  }
                >
                  <X aria-hidden />
                  Remove
                  <span className="sr-only"> line {index + 1}</span>
                </Button>
              </div>
              {line.dateUnread && line.form.givenOn === "" && (
                <p className="flex gap-2">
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
        onClick={() => {
          setLines((current) => [
            ...current,
            { key: nextKey, form: emptyRecordForm(), dateUnread: false },
          ]);
          setNextKey(nextKey + 1);
        }}
      >
        <Plus aria-hidden />
        Add a line
      </Button>

      {problem && <FieldProblem>{problem}</FieldProblem>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={onStartOver}
        >
          Use another photo
        </Button>
        <Button
          type="submit"
          size="lg"
          className="sm:flex-1"
          disabled={!ready || saving}
        >
          {saving
            ? "Saving…"
            : lines.length === 1
              ? "Save 1 record"
              : `Save ${lines.length} records`}
        </Button>
      </div>
    </form>
  );
}
