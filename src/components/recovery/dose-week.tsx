"use client";

import { CircleAlert } from "lucide-react";

import { useLambing } from "@/components/lambing/look-context";
import { PANEL_SECTION } from "@/components/lambing/panel";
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
// stands on an edge and sinks when pressed. The circle is 36px; its tap
// area reaches 6px further out, to the 48px cell.
const TODAY_BUTTON = `relative mx-auto flex size-9 edge items-center justify-center rounded-full border-2 depth-1 after:absolute after:-inset-2 after:rounded-full ${FOCUS} aria-disabled:cursor-default`;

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
  compact = false,
}: {
  cell: DoseCell;
  day: DoseWeekDay;
  row: DoseWeekRow;
  /** True for the dose marked a moment ago: its tick pops in. */
  fresh: boolean;
  pending: boolean;
  onChange: (give: boolean) => void;
  /** The new look's single row: every circle the same 34px. */
  compact?: boolean;
}) {
  // Two medicines can share a time, so the name says which one.
  const what = `${row.medicationName}, ${day.name}, ${row.timeLabel}`;

  if (day.isToday && (cell.state === "due" || cell.state === "given")) {
    const given = cell.state === "given";
    return (
      <button
        type="button"
        aria-label={given ? `Given: ${what}. Undo` : `Mark as given: ${what}`}
        // Not `disabled`: that would drop keyboard focus mid-save.
        aria-disabled={pending}
        onClick={() => {
          if (!pending) onChange(!given);
        }}
        className={cn(
          TODAY_BUTTON,
          compact && "size-[34px]",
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
        <span
          className={cn(
            "mx-auto flex items-center justify-center rounded-full bg-calamansi text-ink",
            compact ? "size-[34px]" : "size-7",
          )}
        >
          <Tick className="size-3.5" />
          <span className="sr-only">Given</span>
        </span>
      );
    case "open":
      // Hollow and dashed, never red: it only means nobody marked it.
      return (
        <span
          className={cn(
            "mx-auto block rounded-full border-2 border-dashed border-input",
            compact ? "size-[34px]" : "size-6",
          )}
        >
          <span className="sr-only">Not marked</span>
        </span>
      );
    case "ahead":
      return compact ? (
        <span className="mx-auto block size-[34px] rounded-full shadow-[inset_0_0_0_2px_var(--color-paper-line)]">
          <span className="sr-only">Coming up</span>
        </span>
      ) : (
        <span className="mx-auto block size-2.5 rounded-full bg-line-edge">
          <span className="sr-only">Coming up</span>
        </span>
      );
    default:
      return compact ? (
        <span className="block text-paper-faint">
          <span aria-hidden>–</span>
          <span className="sr-only">No dose</span>
        </span>
      ) : (
        <span className="sr-only">No dose</span>
      );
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
  const lambing = useLambing() !== null;
  if (rows.length === 0) return null;

  // The new look draws a plan with one dose a day as a single row of
  // days; more doses keep the grid, a row per dose time.
  const single = lambing && rows.length === 1 ? rows[0] : null;
  if (single) {
    return (
      <section aria-labelledby="dose-week" className={className}>
        <h2 id="dose-week" className={PANEL_SECTION}>
          This week
        </h2>
        <ol
          aria-label={`${single.medicationName} at ${single.timeLabel}, Monday to Sunday`}
          className="mt-3.5 grid grid-cols-7 gap-1.5 text-center"
        >
          {single.cells.map((cell, at) => {
            const day = days[at];
            return (
              <li
                key={cell.date}
                aria-current={day.isToday ? "date" : undefined}
              >
                <span
                  aria-hidden
                  className={cn(
                    "text-[12.5px] font-extrabold",
                    day.isToday ? "text-ube-ink" : "text-paper-muted",
                  )}
                >
                  {day.letter}
                </span>
                <span className="sr-only">
                  {day.isToday ? `${day.name}, today` : day.name}:{" "}
                </span>
                <div className="mt-1.5 flex h-[34px] items-center justify-center">
                  <Dose
                    compact
                    cell={cell}
                    day={day}
                    row={single}
                    fresh={
                      justGiven === doseKey(single.medicationId, cell.slot)
                    }
                    pending={pending}
                    onChange={(give) =>
                      change(single.medicationId, cell.slot, give)
                    }
                  />
                </div>
              </li>
            );
          })}
        </ol>
        {problem && (
          <p role="alert" className="mt-2 flex gap-2 type-body">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {problem}
          </p>
        )}
      </section>
    );
  }

  // The rows, grouped under the medicine they belong to.
  const medicines = rows.reduce<
    { id: string; name: string; rows: DoseWeekRow[] }[]
  >((groups, row) => {
    const group = groups.find((item) => item.id === row.medicationId);
    if (group) group.rows.push(row);
    else {
      groups.push({
        id: row.medicationId,
        name: row.medicationName,
        rows: [row],
      });
    }
    return groups;
  }, []);

  const tappable = rows.some((row) =>
    row.cells.some(
      (cell, index) => days[index].isToday && cell.state !== "off",
    ),
  );

  return (
    <section aria-labelledby="dose-week" className={className}>
      <h2
        id="dose-week"
        className={lambing ? PANEL_SECTION : "type-section text-ink"}
      >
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
                <span
                  aria-hidden
                  className={cn(
                    "mx-auto flex size-7 items-center justify-center rounded-full type-eyebrow",
                    day.isToday ? "bg-ube-tint text-ube-ink" : "text-muted",
                  )}
                >
                  {day.letter}
                </span>
                <span className="sr-only">
                  {day.isToday ? `${day.name}, today` : day.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {/* One group of rows per medicine, headed by its name. */}
        {medicines.map((medicine) => (
          <tbody key={medicine.id}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={8}
                className="border-t-2 border-line pt-3 pb-1 text-left type-caption font-bold text-ink"
              >
                {medicine.name}
              </th>
            </tr>
            {medicine.rows.map((row) => (
              <tr key={row.key}>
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
            ))}
          </tbody>
        ))}
      </table>
      {/* The key: each state's own shape beside its name. */}
      <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 type-caption text-muted">
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="flex size-5 items-center justify-center rounded-full bg-calamansi text-ink"
          >
            <Tick className="size-3" />
          </span>
          Given
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-5 rounded-full border-2 border-dashed border-input"
          />
          Not marked
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="flex size-5 items-center justify-center">
            <span className="size-2.5 rounded-full bg-line-edge" />
          </span>
          Coming up
        </li>
      </ul>
      {tappable && (
        <p className="mt-1.5 type-caption text-muted">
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
