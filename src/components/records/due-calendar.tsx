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

/**
 * A month calendar with a dot on each day something is due. `today` comes
 * from the server as a Manila date, so server and browser always agree.
 */
export function DueCalendar({
  today,
  items,
}: {
  today: string;
  items: readonly DueItem[];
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

  function shift(by: number) {
    const target = new Date(Date.UTC(year, monthNumber - 1 + by, 1));
    setMonth(target.toISOString().slice(0, 7));
  }

  return (
    <div className="rounded-3xl border-2 border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => shift(-1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p aria-live="polite" className="text-lg font-extrabold">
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
      <table className="mt-3 w-full table-fixed text-center">
        <thead>
          <tr>
            {WEEKDAYS.map((weekday) => (
              <th
                key={weekday}
                scope="col"
                className="pb-2 text-sm text-muted-foreground"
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
                  <td key={column} className="p-0.5">
                    <div
                      aria-current={day === today ? "date" : undefined}
                      className={cn(
                        "flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl",
                        day === today &&
                          "bg-secondary font-extrabold text-ube-edge",
                      )}
                    >
                      {date}
                      {due.length > 0 && (
                        <>
                          <span
                            aria-hidden
                            className="size-1.5 rounded-full bg-sky"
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
    </div>
  );
}
