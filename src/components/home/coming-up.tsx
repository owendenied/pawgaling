import Link from "next/link";

import { CalendarIcon } from "@/components/icons/place-icons";
import { IconTile } from "@/components/ui/row";
import { formatDayAndTime } from "@/lib/format/dates";
import type { Quest } from "@/lib/home/today";
import type { Reminder } from "@/lib/types/records";
import { cn } from "@/lib/utils";

import { QuestRow } from "./quest-row";

/** How many reminders Home shows: the next two, the rest are in Records. */
export const COMING_UP_ROWS = 2;

/**
 * What needs doing for the pet, in one plain list under one heading:
 * today's quests first (the doses due today and the check-in), then the
 * next two reminders. Each row opens where it's handled: a check-in or a
 * dose opens the recovery plan, the rest Records, with "See all records"
 * beside the heading. No frame: the rows are set apart by hairlines, so
 * the status card above stays the one card in the panel.
 *
 * Phones show the quests and `phoneRows` reminders, so the sheet stays
 * short above its button.
 */
export function ComingUp({
  quests = [],
  reminders,
  petId,
  petName,
  phoneRows,
  now,
}: {
  /** Today's quests; none on a day with nothing due. */
  quests?: readonly Quest[];
  /** The pet's upcoming reminders, soonest first. */
  reminders: readonly Reminder[];
  petId: string;
  petName: string;
  /** How many reminders a phone shows. */
  phoneRows: number;
  now: Date;
}) {
  const rows = reminders.slice(0, COMING_UP_ROWS);
  const records = `/records?pet=${petId}`;
  const empty = quests.length === 0 && rows.length === 0;

  return (
    <section
      aria-labelledby="home-coming-up"
      // With nothing for a phone to show, the heading goes too.
      className={cn(
        quests.length === 0 && phoneRows === 0 && "hidden md:block",
      )}
    >
      {/* With quests, a phone's sheet is short above its button, so the
          heading is for screen readers only there and the first quest
          shows in full; Records is one tap away in the bar. */}
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="home-coming-up"
          className={cn(
            "type-section text-ink",
            quests.length > 0 && "max-md:sr-only",
          )}
        >
          {quests.length > 0 ? "Today and coming up" : "Coming up"}
        </h2>
        <Link
          href={records}
          className={cn(
            "shrink-0 rounded-md text-sm font-extrabold text-ube underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
            quests.length > 0 && "max-md:hidden",
          )}
        >
          See all records
        </Link>
      </div>
      {empty ? (
        <p className="mt-2 type-body">
          No reminders for {petName} yet. Add a record to get one.
        </p>
      ) : (
        <ul
          className={cn(
            "flex flex-col divide-y-2 divide-line md:mt-1.5",
            quests.length === 0 && "mt-1.5",
          )}
        >
          {quests.map((quest) => (
            <li key={quest.id}>
              <QuestRow quest={quest} />
            </li>
          ))}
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
                className="-mx-2 flex min-h-16 items-center gap-3.5 rounded-2xl px-2 py-2.5 outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:bg-cloud"
              >
                <IconTile tone="sky">
                  <CalendarIcon />
                </IconTile>
                <span className="min-w-0">
                  <span className="block truncate type-option text-ink md:whitespace-normal">
                    {reminder.title}
                  </span>
                  <span className="block type-caption text-muted tabular-nums">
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
