import { formatDayAndTime, formatDueIn, manilaDay } from "@/lib/format/dates";
import type { Reminder } from "@/lib/types/records";

// Calendar days are built and read in UTC, as in the due calendar.
const monthShort = new Intl.DateTimeFormat("en-PH", {
  timeZone: "UTC",
  month: "short",
});

/**
 * The one thing people open Records to see: what's due next. A flat sky
 * card (information, not a button) with the date set large on a little
 * tear-off calendar page. The page is decoration; the same date is in
 * the text beside it for screen readers.
 */
export function NextDueCard({
  reminder,
  now,
}: {
  reminder: Reminder;
  now: Date;
}) {
  const day = manilaDay(reminder.dueAt);
  const date = new Date(`${day}T00:00:00Z`);

  return (
    <section
      aria-labelledby="next-due"
      className="flex items-center gap-4 rounded-card bg-sky-tint p-4 md:gap-5 md:p-5"
    >
      <div
        aria-hidden
        className="w-[72px] shrink-0 overflow-hidden rounded-2xl border-2 border-sky-edge bg-snow text-center md:w-20"
      >
        <p className="bg-sky py-0.5 type-eyebrow text-ink">
          {monthShort.format(date)}
        </p>
        <p className="py-2 type-stat text-ink">{date.getUTCDate()}</p>
      </div>
      <div className="min-w-0 flex-1">
        <h2 id="next-due" className="type-caption font-extrabold text-sky-ink">
          Next due
        </h2>
        <p className="mt-1 type-option text-ink">{reminder.title}</p>
        <p className="mt-0.5 type-caption text-sky-ink tabular-nums">
          {formatDayAndTime(reminder.dueAt, now)} ·{" "}
          {formatDueIn(reminder.dueAt, now)}
        </p>
      </div>
    </section>
  );
}
