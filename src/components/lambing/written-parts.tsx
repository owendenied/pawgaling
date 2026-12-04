import { Sparkle } from "lucide-react";
import type { ReactNode } from "react";

import { writtenBy } from "@/components/summary/summary-words";
import type { SummaryWritten } from "@/lib/types/summary";
import { cn } from "@/lib/utils";

/*
 * The vet summary's written part in the new look's document style,
 * shared by the read-only paper and the owner's view of it (which adds
 * an Edit button). Plain markup only, so both server and client screens
 * can use it.
 */

/** A section heading on the document. */
export const DOC_H2 =
  "mt-7 mb-2.5 font-heading text-[19px] font-semibold text-ink";

const shortDay = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
});
const longDay = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
  year: "numeric",
});

/**
 * A day on the timeline: "Dec 1", with the year only when it isn't the
 * year the summary was prepared in, so dates across New Year stay clear.
 */
export function timelineDay(day: string, preparedYear: number): string {
  const date = new Date(`${day}T12:00:00+08:00`);
  return Number(day.slice(0, 4)) === preparedYear
    ? shortDay.format(date)
    : longDay.format(date);
}

/** A section heading, with anything that belongs at its end. */
export function DocHeading({
  id,
  end,
  className,
  children,
}: {
  id?: string;
  end?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  if (!end)
    return (
      <h2 id={id} className={cn(DOC_H2, className)}>
        {children}
      </h2>
    );
  return (
    <div
      className={cn(
        "mt-7 mb-2.5 flex items-center justify-between gap-3",
        className,
      )}
    >
      <h2 id={id} className={cn(DOC_H2, "my-0")}>
        {children}
      </h2>
      {end}
    </div>
  );
}

/**
 * The overview, who wrote it, and the timeline. `end` sits beside the
 * Summary heading (the owner's Edit button); `note` follows the line on
 * who wrote it.
 */
export function WrittenSummary({
  written,
  preparedYear,
  end,
  note,
}: {
  written: SummaryWritten;
  preparedYear: number;
  end?: ReactNode;
  note?: string;
}) {
  return (
    <>
      <DocHeading end={end}>Summary</DocHeading>
      <p className="text-[16px] leading-[1.55] text-ink">{written.overview}</p>
      <p className="mt-2 flex items-start gap-1.5 text-[12.5px] leading-[1.45] font-extrabold text-paper-muted">
        <Sparkle aria-hidden className="mt-px size-3.5 shrink-0" />
        <span>
          {writtenBy(written)}
          {note && ` ${note}`}
        </span>
      </p>
      {written.timeline.length > 0 && (
        <>
          <DocHeading>Timeline</DocHeading>
          <ol className="flex flex-col gap-2">
            {written.timeline.map((line) => (
              <li
                key={`${line.date}-${line.event}`}
                className="grid grid-cols-[96px_1fr] gap-3 text-[15px] leading-[1.45] text-ink"
              >
                <time
                  dateTime={line.date}
                  className="font-extrabold text-paper-muted"
                >
                  {timelineDay(line.date, preparedYear)}
                </time>
                {line.event}
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}

/** A plain list with ink dots on the document. */
export function DocList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="flex gap-3 text-[16px] leading-[1.45] text-ink-soft before:mt-[9px] before:size-[7px] before:shrink-0 before:rounded-full before:bg-ink"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
