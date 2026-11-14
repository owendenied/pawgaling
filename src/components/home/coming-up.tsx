import Link from "next/link";

import { CalendarIcon } from "@/components/icons/place-icons";
import { IconTile } from "@/components/ui/row";
import { formatDayAndTime } from "@/lib/format/dates";
import type { Reminder } from "@/lib/types/records";
import { cn } from "@/lib/utils";

/** How many reminders Home shows: the next two, the rest are in Records. */
export const COMING_UP_ROWS = 2;

/**
 * What's coming up for the pet: the next two reminders, each a row that
 * opens where it's handled (a check-in or a dose opens the recovery plan,
 * the rest Records), with "See all records" beside the heading. Phones
 * show `phoneRows` rows, so the sheet stays short above its button; 0
 * hides the list on phones. From 768px it's a bordered card.
 */
export function ComingUp({
  reminders,
  petId,
  phoneRows,
  now,
}: {
  /** The pet's upcoming reminders, soonest first. */
  reminders: readonly Reminder[];
  petId: string;
  /** How many rows a phone shows. */
  phoneRows: number;
  now: Date;
}) {
  const rows = reminders.slice(0, COMING_UP_ROWS);
  const records = `/records?pet=${petId}`;

  return (
    <section
      aria-labelledby="home-coming-up"
      className={cn(
        "md:block md:rounded-card md:border-2 md:border-line md:bg-snow md:px-4 md:pt-4 md:pb-2",
        phoneRows === 0 && "hidden",
      )}
    >
      <div className="mb-1 flex items-baseline justify-between gap-3 md:px-2">
        <h2 id="home-coming-up" className="type-eyebrow text-muted">
          Coming up
        </h2>
        <Link
          href={records}
          className="rounded-md text-sm font-extrabold text-ube underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          See all records
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="pb-3 type-body md:px-2">Nothing due soon.</p>
      ) : (
        <ul className="-mx-2 flex flex-col md:mx-0">
          {rows.map((reminder, index) => (
            <li
              key={reminder.id}
              className={cn(index >= phoneRows && "hidden md:block")}
            >
              <Link
                href={
                  reminder.kind === "check_in" || reminder.kind === "medication"
                    ? `/recovery?pet=${petId}`
                    : records
                }
                className="flex min-h-16 items-center gap-3.5 rounded-2xl px-2 py-2.5 outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:bg-cloud"
              >
                <IconTile tone="sky">
                  <CalendarIcon />
                </IconTile>
                <span className="min-w-0">
                  <span className="block truncate type-option text-ink md:whitespace-normal">
                    {reminder.title}
                  </span>
                  <span className="block type-caption text-muted">
                    {formatDayAndTime(reminder.dueAt, now)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
