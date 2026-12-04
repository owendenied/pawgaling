"use client";

import { Plus, Sparkles, X } from "lucide-react";
import { useState, useTransition, type ReactNode } from "react";

import {
  draftWrittenSummary,
  removeWrittenSummary,
  saveWrittenSummary,
  type DraftResult,
} from "@/app/(app)/summary/[id]/actions";
import { useLambing } from "@/components/lambing/look-context";
import { DOC_H2 } from "@/components/lambing/written-parts";
import { FieldProblem } from "@/components/records/record-fields";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { writtenInputSchema, type SummaryWritten } from "@/lib/types/summary";

import { writtenBy } from "./summary-words";

const INPUT =
  "rounded-xl border-2 border-input bg-card px-4 font-normal outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

const DRAFT_PROBLEMS: Record<Exclude<DraftResult["status"], "done">, string> = {
  demo: "Create an account to write summaries.",
  busy: "Pawgaling is busy right now. Try again in a moment, or write it yourself.",
  timeout: "That took too long. Try again, or write it yourself.",
  limit:
    "That's a lot of drafts for today. Write it yourself, or draft again tomorrow.",
  invalid: "The draft didn't come out right. Try again, or write it yourself.",
  error: "We couldn't draft it. Try again, or write it yourself.",
};

interface Line {
  key: number;
  value: string;
}
interface DatedLine extends Line {
  date: string;
}

function Shell({ children }: { children: ReactNode }) {
  // The new look: part of the document, under its own heading.
  if (useLambing())
    return (
      <section
        aria-labelledby="written-heading"
        className="flex flex-col gap-4 print:hidden"
      >
        <h2 id="written-heading" className={`${DOC_H2} mb-0`}>
          Summary for the vet
        </h2>
        {children}
      </section>
    );
  return (
    <section
      aria-labelledby="written-heading"
      className="flex flex-col gap-4 surface p-5 md:p-6 print:hidden"
    >
      <h2 id="written-heading" className="text-xl font-extrabold">
        Summary for the vet
      </h2>
      {children}
    </section>
  );
}

function Confirm({
  trigger,
  title,
  description,
  action,
  onConfirm,
}: {
  trigger: string;
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * The written part of the summary, for the owner: AI drafts an overview,
 * a timeline and questions for the vet from the records, and the owner
 * checks and changes every line before sharing. They can also write it
 * themselves, draft it again, or remove it.
 */
export function WrittenEditor({
  summaryId,
  written,
  onDone,
  onCancel,
}: {
  /** The summary page's id. */
  summaryId: string;
  written: SummaryWritten | null;
  /** After a save or a new draft: the new look shows the text again. */
  onDone?: () => void;
  /** The new look: back to the text without saving. */
  onCancel?: () => void;
}) {
  const [writing, setWriting] = useState(written !== null);
  const [overview, setOverview] = useState(written?.overview ?? "");
  const [timeline, setTimeline] = useState<DatedLine[]>(
    () =>
      written?.timeline.map((line, index) => ({
        key: index,
        date: line.date,
        value: line.event,
      })) ?? [],
  );
  const [questions, setQuestions] = useState<Line[]>(
    () =>
      written?.questionsForVet.map((value, index) => ({
        key: 100 + index,
        value,
      })) ?? [],
  );
  const [nextKey, setNextKey] = useState(1000);
  const [dirty, setDirty] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const parsed = writtenInputSchema.safeParse({
    overview,
    timeline: timeline.map((line) => ({ date: line.date, event: line.value })),
    questionsForVet: questions.map((line) => line.value),
  });

  function change<T>(setter: (value: T) => void, value: T) {
    setter(value);
    setDirty(true);
  }

  function newKey() {
    setNextKey(nextKey + 1);
    return nextKey;
  }

  function draft() {
    setProblem(null);
    startTransition(async () => {
      const result = await draftWrittenSummary(summaryId);
      // A new draft re-renders the page, which starts this editor afresh.
      if (result.status !== "done") setProblem(DRAFT_PROBLEMS[result.status]);
      else onDone?.();
    });
  }

  function save() {
    if (!parsed.success) return;
    setProblem(null);
    startTransition(async () => {
      const result = await saveWrittenSummary({
        id: summaryId,
        written: parsed.data,
      });
      // Saved: the page re-renders with it, which starts this editor afresh.
      if (result) setProblem(result.error);
      else onDone?.();
    });
  }

  function remove() {
    startTransition(async () => {
      if (!(await removeWrittenSummary(summaryId))) {
        setProblem(
          "We couldn't remove it. Check your connection and try again.",
        );
      }
    });
  }

  if (!writing) {
    return (
      <Shell>
        <p>
          Pawgaling can draft a short summary, a timeline and questions for the
          vet from the records below. You check and change every word before you
          share it.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button disabled={pending} onClick={draft}>
            <Sparkles aria-hidden />
            {pending ? "Writing…" : "Draft with AI"}
          </Button>
          <Button variant="secondary" onClick={() => setWriting(true)}>
            Write it yourself
          </Button>
        </div>
        {problem && <FieldProblem>{problem}</FieldProblem>}
      </Shell>
    );
  }

  return (
    <Shell>
      {written && (
        <p className="text-muted">
          {writtenBy(written)} Check every line against what you know, and
          change anything that&apos;s off. Links you already shared keep the
          version they were made with.
        </p>
      )}
      <label className="flex flex-col gap-2 font-extrabold">
        Summary
        <textarea
          value={overview}
          onChange={(event) => change(setOverview, event.target.value)}
          rows={5}
          maxLength={1500}
          className={`${INPUT} py-3`}
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-extrabold">Timeline</legend>
        {timeline.map((line, index) => (
          <div key={line.key} className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label={`Date of timeline line ${index + 1}`}
              value={line.date}
              onChange={(event) =>
                change(
                  setTimeline,
                  timeline.map((other) =>
                    other.key === line.key
                      ? { ...other, date: event.target.value }
                      : other,
                  ),
                )
              }
              className={`${INPUT} h-12`}
            />
            <input
              aria-label={`Timeline line ${index + 1}`}
              value={line.value}
              maxLength={200}
              onChange={(event) =>
                change(
                  setTimeline,
                  timeline.map((other) =>
                    other.key === line.key
                      ? { ...other, value: event.target.value }
                      : other,
                  ),
                )
              }
              className={`${INPUT} h-12 min-w-0 flex-1`}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove timeline line ${index + 1}`}
              onClick={() =>
                change(
                  setTimeline,
                  timeline.filter((other) => other.key !== line.key),
                )
              }
            >
              <X aria-hidden />
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={timeline.length >= 20}
          onClick={() =>
            change(setTimeline, [
              ...timeline,
              { key: newKey(), date: "", value: "" },
            ])
          }
        >
          <Plus aria-hidden /> Add a line
        </Button>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-extrabold">Questions for the vet</legend>
        {questions.map((line, index) => (
          <div key={line.key} className="flex items-center gap-2">
            <input
              aria-label={`Question ${index + 1}`}
              value={line.value}
              maxLength={200}
              onChange={(event) =>
                change(
                  setQuestions,
                  questions.map((other) =>
                    other.key === line.key
                      ? { ...other, value: event.target.value }
                      : other,
                  ),
                )
              }
              className={`${INPUT} h-12 min-w-0 flex-1`}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove question ${index + 1}`}
              onClick={() =>
                change(
                  setQuestions,
                  questions.filter((other) => other.key !== line.key),
                )
              }
            >
              <X aria-hidden />
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          disabled={questions.length >= 10}
          onClick={() =>
            change(setQuestions, [...questions, { key: newKey(), value: "" }])
          }
        >
          <Plus aria-hidden /> Add a question
        </Button>
      </fieldset>

      {problem && <FieldProblem>{problem}</FieldProblem>}

      <div className="flex flex-wrap gap-3">
        <Button disabled={!dirty || !parsed.success || pending} onClick={save}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        {written?.edited ? (
          <Confirm
            trigger="Draft again with AI"
            title="Replace your changes?"
            description="A new AI draft replaces what's here, including your changes."
            action="Draft again"
            onConfirm={draft}
          />
        ) : (
          <Button variant="secondary" disabled={pending} onClick={draft}>
            <Sparkles aria-hidden />
            {written ? "Draft again with AI" : "Draft with AI"}
          </Button>
        )}
        {onCancel && (
          <Button variant="ghost" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        )}
        {written && (
          <Confirm
            trigger="Remove"
            title="Remove the written summary?"
            description="The summary keeps the records, without the AI text or your changes."
            action="Remove"
            onConfirm={remove}
          />
        )}
      </div>
    </Shell>
  );
}
