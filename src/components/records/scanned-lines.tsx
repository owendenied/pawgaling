"use client";

import { Check, Info, Pencil, Plus, Sparkles, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { Button } from "@/components/ui/button";
import { formatFullDate } from "@/lib/format/dates";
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
  const lambing = useLambing() !== null;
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

  if (lambing)
    return (
      <form id={id} onSubmit={submit}>
        <LineList
          lines={lines}
          onLinesChange={onLinesChange}
          onChange={change}
          nextKey={nextKey}
          partlyUnreadable={partlyUnreadable}
          species={species}
          today={today}
          problem={problem}
        />
      </form>
    );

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
              className="flex flex-col gap-5 surface p-4 md:p-5"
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

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/**
 * The new look's review: one list with a line per record, each showing
 * what was read with an Edit button that opens its fields. Lines that
 * still need something (a date the card didn't show) start open.
 */
function LineList({
  lines,
  onLinesChange,
  onChange,
  nextKey,
  partlyUnreadable,
  species,
  today,
  problem,
}: {
  lines: readonly ScannedLine[];
  onLinesChange: (lines: ScannedLine[]) => void;
  onChange: (key: number, changes: Partial<RecordForm>) => void;
  nextKey: number;
  partlyUnreadable: boolean;
  species: Species;
  today: string;
  problem: string | null;
}) {
  const complete = (line: ScannedLine) =>
    recordFromForm(line.form, today) !== null;
  const [open, setOpen] = useState<ReadonlySet<number>>(
    () =>
      new Set(lines.filter((line) => !complete(line)).map((line) => line.key)),
  );
  const toggle = (key: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return (
    <div className="flex flex-col">
      {partlyUnreadable && (
        <p className="mb-4 rounded-[18px] bg-mango-tint px-4 py-3 text-[15px] leading-snug font-bold text-mango-ink">
          Some of the card couldn&apos;t be read. Add anything missing with Add
          a line.
        </p>
      )}

      {lines.length === 0 ? (
        <p className="rounded-[20px] border-[1.5px] border-paper-line px-4 py-5 text-[15px] font-bold text-muted">
          No lines left. Add one, or go back for another photo.
        </p>
      ) : (
        <ol className="divide-y-[1.5px] divide-paper-line rounded-[20px] border-[1.5px] border-paper-line">
          {lines.map((line, index) => {
            const isOpen = open.has(line.key);
            const ready = complete(line);
            const name = line.form.name.trim() || `Line ${index + 1}`;
            const editor = `line-${line.key}`;
            return (
              <li key={line.key} className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={
                      ready
                        ? "flex size-8 shrink-0 items-center justify-center rounded-full bg-calamansi-tint text-calamansi-ink"
                        : "flex size-8 shrink-0 items-center justify-center rounded-full bg-mango-tint text-mango-ink"
                    }
                  >
                    {ready ? (
                      <Check className="size-4" strokeWidth={3} />
                    ) : (
                      <Pencil className="size-4" strokeWidth={2.4} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-extrabold text-ink">
                      {name}
                    </p>
                    <p className="text-[14px] leading-snug font-semibold text-muted">
                      {lineDates(line)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={editor}
                    onClick={() => toggle(line.key)}
                    className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-snow px-3.5 text-[14px] font-extrabold text-ink transition-transform duration-150 active:scale-[0.97] lg:bg-paper ${FOCUS}`}
                  >
                    {isOpen ? (
                      <Check aria-hidden className="size-4" strokeWidth={2.6} />
                    ) : (
                      <Pencil
                        aria-hidden
                        className="size-4"
                        strokeWidth={2.2}
                      />
                    )}
                    {isOpen ? "Done" : "Edit"}
                    <span className="sr-only"> {name}</span>
                  </button>
                </div>
                {isOpen && (
                  <div
                    id={editor}
                    role="group"
                    aria-label={name}
                    className="mt-4 flex flex-col gap-5 pb-1"
                  >
                    {line.dateUnread && line.form.givenOn === "" && (
                      <p className="flex gap-2 text-[15px] font-bold text-ink">
                        <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
                        We couldn&apos;t read the date. Type it from the card.
                      </p>
                    )}
                    <RecordFields
                      form={line.form}
                      onChange={(changes) => onChange(line.key, changes)}
                      species={species}
                      today={today}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="-ml-2 self-start text-muted"
                      onClick={() =>
                        onLinesChange(
                          lines.filter((other) => other.key !== line.key),
                        )
                      }
                    >
                      <X aria-hidden />
                      Remove this line
                      <span className="sr-only"> ({name})</span>
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <button
        type="button"
        onClick={() => {
          onLinesChange([
            ...lines,
            { key: nextKey, form: emptyRecordForm(), dateUnread: false },
          ]);
          setOpen((current) => new Set(current).add(nextKey));
        }}
        className={`mt-3 flex h-10 items-center gap-1.5 self-start rounded-full px-1 text-[15px] font-extrabold text-ube-ink ${FOCUS}`}
      >
        <Plus aria-hidden className="size-[18px]" strokeWidth={2.6} />
        Add a line
      </button>

      <p className="mt-3 flex items-center gap-2 text-[14px] font-bold text-muted">
        <Sparkles aria-hidden className="size-4 shrink-0" />
        Read by AI from your photo.
      </p>

      {problem && (
        <div className="mt-4">
          <FieldProblem>{problem}</FieldProblem>
        </div>
      )}
    </div>
  );
}

/** "Given May 17, 2026 · next May 17, 2027", or what's still missing. */
function lineDates({ form }: ScannedLine): string {
  if (!form.givenOn) return "Date given still to add";
  const given = `Given ${formatFullDate(form.givenOn)}`;
  return form.nextDueOn
    ? `${given} · next ${formatFullDate(form.nextDueOn)}`
    : given;
}
