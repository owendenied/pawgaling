import Link from "next/link";

import { CalendarIcon } from "@/components/icons/place-icons";
import { formatDayAndTime } from "@/lib/format/dates";
import type { Reminder } from "@/lib/types/records";
import { cn } from "@/lib/utils";

/**
 * What's coming up for the pet: the next reminders, each a row that
 * opens where it's handled (a check-in or a dose opens the recovery
 * plan, the rest Records), with "See all records" beside the heading.
 * Phones show `phoneRows` rows, so the sheet ends cleanly above its
 * button; 0 hides the list on phones. Desktop shows three. On phones
 * the rows are white on the paper sheet; on desktop they sit plainly in
 * the panel's card.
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
  const rows = reminders.slice(0, 3);
  const records = `/records?pet=${petId}`;

  return (
    <section
      aria-labelledby="home-coming-up"
      className={cn(
        "md:block md:rounded-panel md:bg-paper md:px-6 md:py-[22px]",
        phoneRows === 0 && "hidden",
      )}
    >
      <div className="mb-2.5 flex items-baseline justify-between gap-3 md:mb-3">
        <h2 id="home-coming-up" className="text-[21px] md:text-[22px]">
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
        <p className="text-[15px] text-muted">Nothing due soon.</p>
      ) : (
        <ul className="flex flex-col gap-2 md:gap-3">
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
                className="flex items-center gap-3 rounded-2xl bg-card px-3 py-[9px] shadow-row outline-hidden transition-transform duration-80 ease-out-strong hover:bg-ube-tint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] md:-mx-2 md:bg-transparent md:px-2 md:py-1.5 md:shadow-none reduce-motion:transition-none"
              >
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-tint text-sky-ink md:size-[38px]"
                >
                  <CalendarIcon className="size-[22px] md:size-5" />
                </span>
                <span className="min-w-0">
                  {/* One line on a phone, so the sheet stays short. */}
                  <span className="block truncate text-[15px] font-bold md:overflow-visible md:font-extrabold md:whitespace-normal">
                    {reminder.title}
                  </span>
                  <span className="block text-[13px] text-muted">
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
