"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface DueItem {
  /** Manila date, "YYYY-MM-DD". */
  day: string;
  label: string;
}

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
// Dates here are calendar days, so they're built and read in UTC.
const monthTitle = new Intl.DateTimeFormat("en-PH", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
const monthName = new Intl.DateTimeFormat("en-PH", {
  timeZone: "UTC",
  month: "long",
});
const shortDay = new Intl.DateTimeFormat("en-PH", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * A month calendar with a dot on each day something is due. Today is a
 * bordered ube-tint tile, so it doesn't rest on colour; a due day carries
 * a sky dot and, for screen readers, the names of what's due. `today`
 * comes from the server as a Manila date, so server and browser always
 * agree. Months change without sliding: it's a quick, repeated action.
 * Under the grid, the month's due items are listed in words; a month
 * with nothing due says so and offers to jump to the next one that has
 * something, so an empty month never looks like an empty calendar.
 */
export function DueCalendar({
  today,
  items,
  outlined = false,
}: {
  today: string;
  items: readonly DueItem[];
  /** The new look's panel: a hairline outline instead of a card. */
  outlined?: boolean;
}) {
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const cells = [
    ...Array<null>(first.getUTCDay()).fill(null),
    ...Array.from({ length }, (_, index) => index + 1),
  ];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7),
  );

  const inMonth = items
    .filter((item) => item.day.startsWith(month))
    .toSorted((a, b) => a.day.localeCompare(b.day));
  const nextDue = items
    .filter((item) => item.day.slice(0, 7) > month)
    .toSorted((a, b) => a.day.localeCompare(b.day))[0];

  function shift(by: number) {
    const target = new Date(Date.UTC(year, monthNumber - 1 + by, 1));
    setMonth(target.toISOString().slice(0, 7));
  }

  return (
    <div
      className={
        outlined
          ? "rounded-[20px] border-[1.5px] border-paper-line p-3"
          : "surface p-3 md:p-4"
      }
    >
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => shift(-1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p aria-live="polite" className="type-section text-ink">
          {monthTitle.format(first)}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next month"
          onClick={() => shift(1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <table className="mt-2 w-full table-fixed border-separate border-spacing-1 text-center">
        <thead>
          <tr>
            {WEEKDAYS.map((weekday) => (
              <th
                key={weekday}
                scope="col"
                className="pb-1 type-caption font-extrabold text-muted"
              >
                <span aria-hidden>{weekday[0]}</span>
                <span className="sr-only">{weekday}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={index}>
              {week.map((date, column) => {
                if (date === null) return <td key={column} />;
                const day = `${month}-${String(date).padStart(2, "0")}`;
                const due = items.filter((item) => item.day === day);
                return (
                  <td key={column} className="p-0">
                    <div
                      aria-current={day === today ? "date" : undefined}
                      className={cn(
                        "flex h-12 flex-col items-center justify-center gap-1 rounded-xl border-2 border-transparent text-[17px] font-bold text-ink md:h-14",
                        due.length > 0 && "bg-sky-tint text-sky-ink",
                        day === today &&
                          "border-ube bg-ube-tint font-extrabold text-ube-ink",
                      )}
                    >
                      {date}
                      {due.length > 0 && (
                        <>
                          <span
                            aria-hidden
                            className="size-2 rounded-full bg-sky-ink"
                          />
                          <span className="sr-only">
                            {`: ${due.map((item) => item.label).join(", ")}`}
                          </span>
                        </>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 border-t-2 border-line px-1 pt-3">
        {inMonth.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {inMonth.map((item) => (
              <li
                key={`${item.day} ${item.label}`}
                className="flex items-baseline gap-2.5 text-[15px]"
              >
                <span
                  aria-hidden
                  className="size-2 shrink-0 translate-y-[-1px] rounded-full bg-sky-ink"
                />
                <span className="font-bold text-ink tabular-nums">
                  {shortDay.format(asDate(item.day))}
                </span>
                <span className="min-w-0 text-ink-soft">{item.label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-caption text-muted">
            Nothing due in {monthName.format(first)}.
            {nextDue && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => setMonth(nextDue.day.slice(0, 7))}
                  className="rounded-md font-bold text-ube-ink underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
                >
                  Next: {shortDay.format(asDate(nextDue.day))}
                </button>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
