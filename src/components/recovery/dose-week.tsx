"use client";

import { CircleAlert } from "lucide-react";
import { Fragment } from "react";

import { Tick } from "@/components/ui/option-card";
import type { Medication } from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

import {
  doseKey,
  givenDoses,
  useDoseMarking,
  useDoseMarks,
} from "./dose-marks";
import {
  doseWeek,
  type DoseCell,
  type DoseWeekDay,
  type DoseWeekRow,
} from "./dose-week-model";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// Today's dose is the one cell that can be tapped, so it's the one that
// stands on an edge and sinks when pressed.
const TODAY_BUTTON = `mx-auto flex size-9 edge items-center justify-center rounded-full border-2 depth-1 ${FOCUS} disabled:cursor-default`;

/**
 * One cell: a dot whose shape says the state, with the words for screen
 * readers. Only today's dose is a button; tapping it marks the dose as
 * given, and tapping it again undoes that.
 */
function Dose({
  cell,
  day,
  row,
  fresh,
  pending,
  onChange,
}: {
  cell: DoseCell;
  day: DoseWeekDay;
  row: DoseWeekRow;
  /** True for the dose marked a moment ago: its tick pops in. */
  fresh: boolean;
  pending: boolean;
  onChange: (give: boolean) => void;
}) {
  const what = `${day.name}, ${row.timeLabel}`;

  if (day.isToday && (cell.state === "due" || cell.state === "given")) {
    const given = cell.state === "given";
    return (
      <button
        type="button"
        aria-pressed={given}
        aria-label={given ? `Given: ${what}. Undo` : `Mark as given: ${what}`}
        disabled={pending}
        onClick={() => onChange(!given)}
        className={cn(
          TODAY_BUTTON,
          given
            ? "border-transparent bg-calamansi text-ink [--edge:var(--color-calamansi-edge)]"
            : "border-ube bg-snow [--edge:var(--color-ube)]",
        )}
      >
        {given && (
          <Tick
            className={cn(
              "size-4.5",
              fresh && "animate-pop-in reduce-motion:animate-fade-in",
            )}
          />
        )}
      </button>
    );
  }

  switch (cell.state) {
    case "given":
      return (
        <span className="mx-auto flex size-7 items-center justify-center rounded-full bg-calamansi text-ink">
          <Tick className="size-3.5" />
          <span className="sr-only">Given</span>
        </span>
      );
    case "open":
      // Hollow and dashed, never red: it only means nobody marked it.
      return (
        <span className="mx-auto block size-6 rounded-full border-2 border-dashed border-input">
          <span className="sr-only">Not marked</span>
        </span>
      );
    case "ahead":
      return (
        <span className="mx-auto block size-2.5 rounded-full bg-line-edge">
          <span className="sr-only">Coming up</span>
        </span>
      );
    default:
      return <span className="sr-only">No dose</span>;
  }
}

/**
 * This week's doses as a grid: a row per dose time, a column per day
 * from Monday to Sunday, today's column marked. A given dose is a filled
 * calamansi dot with a tick, today's is an ube ring to tap, an earlier
 * one nobody marked is a dashed ring, and one still to come is a faint
 * dot. It records what the owner marks; it never says what to give.
 */
export function DoseWeek({
  medications,
  logs,
  nowIso,
  saving,
  className,
}: {
  medications: readonly Medication[];
  /** The saved marks, from the page's data. */
  logs: readonly { medicationId: string; scheduledFor: string }[];
  /** The server's time, so the page and the streak agree on "today". */
  nowIso: string;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  className?: string;
}) {
  const { marked, justGiven } = useDoseMarks();
  const { pending, problem, change } = useDoseMarking(saving);
  const { days, rows } = doseWeek({
    medications,
    given: givenDoses(logs, marked),
    now: new Date(nowIso),
  });
  if (rows.length === 0) return null;

  const tappable = rows.some((row) =>
    row.cells.some(
      (cell, index) => days[index].isToday && cell.state !== "off",
    ),
  );

  return (
    <section aria-labelledby="dose-week" className={className}>
      <h2 id="dose-week" className="type-section text-ink">
        This week
      </h2>
      <table className="mt-3 w-full table-fixed border-separate border-spacing-0">
        <caption className="sr-only">
          Doses marked as given this week, Monday to Sunday
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-[76px] sm:w-28">
              <span className="sr-only">Dose time</span>
            </th>
            {days.map((day) => (
              <th
                key={day.date}
                scope="col"
                aria-current={day.isToday ? "date" : undefined}
                className="pb-1.5 text-center"
              >
                <abbr
                  title={day.isToday ? `${day.name}, today` : day.name}
                  className={cn(
                    "mx-auto flex size-7 items-center justify-center rounded-full type-eyebrow no-underline",
                    day.isToday ? "bg-ube-tint text-ube-ink" : "text-muted",
                  )}
                >
                  {day.letter}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <Fragment key={row.key}>
              {row.medicationId !== rows[index - 1]?.medicationId && (
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={8}
                    className="border-t-2 border-line pt-3 pb-1 text-left type-caption font-bold text-ink"
                  >
                    {row.medicationName}
                  </th>
                </tr>
              )}
              <tr>
                <th
                  scope="row"
                  className="py-1.5 text-left font-heading text-[15px] font-semibold whitespace-nowrap text-ink tabular-nums"
                >
                  {row.timeLabel}
                </th>
                {row.cells.map((cell, at) => (
                  <td key={cell.date} className="h-12 p-0 align-middle">
                    <Dose
                      cell={cell}
                      day={days[at]}
                      row={row}
                      fresh={justGiven === doseKey(row.medicationId, cell.slot)}
                      pending={pending}
                      onChange={(give) =>
                        change(row.medicationId, cell.slot, give)
                      }
                    />
                  </td>
                ))}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
      {tappable && (
        <p className="mt-2 type-caption text-muted">
          Tap today&apos;s circle once a dose is given.
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-2 flex gap-2 type-body">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
      )}
    </section>
  );
}
