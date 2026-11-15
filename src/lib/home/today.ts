import { formatDay, manilaDay } from "@/lib/format/dates";
import type { CheckIn, DoseLog, Medication } from "@/lib/types/recovery";

import { givenOn, takenOn } from "./streak";

/** One thing to do today, as a quest row on Home's Today card. */
export interface Quest {
  id: string;
  kind: "dose" | "check-in";
  /** The medicine's name as the owner typed it, or "Check-in". */
  label: string;
  done: number;
  total: number;
  /** A short note under the bar when the numbers alone don't say it. */
  note: string | null;
  href: string;
}

const clock = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  hour: "numeric",
  minute: "2-digit",
});

// "yesterday" reads as part of the sentence; a date keeps its capitals.
function wasDue(dueAt: string, now: Date): string {
  const day = formatDay(dueAt, now);
  return day === "Yesterday" ? "yesterday" : day;
}

/**
 * What's due today for Home's Today card: each medicine due today with
 * how many of its doses are marked, and the check-in when it's due today
 * (done or not) or was missed and is still waiting. Finished quests stay,
 * ticked, until the day ends. Empty on a day with nothing due, and the
 * card is hidden then.
 *
 * @param input - The active plan's medicines, dose marks and check-ins.
 * @param petId - The pet on screen, for the rows' links.
 * @param now - The current time.
 * @returns The quests, medicines first.
 */
export function todayQuests(
  input: {
    medications: readonly Medication[];
    doseLogs: readonly DoseLog[];
    /** The active plan's check-ins only. */
    checkIns: readonly CheckIn[];
  },
  petId: string,
  now: Date,
): Quest[] {
  const today = manilaDay(now);
  const plan = `/recovery?pet=${petId}`;

  const doses: Quest[] = input.medications
    .filter((medication) => takenOn(medication, today))
    .map((medication) => ({
      id: medication.id,
      kind: "dose",
      label: medication.name,
      done: givenOn(medication, input.doseLogs, today),
      total: medication.doseTimes.length,
      note: null,
      href: plan,
    }));

  const byDue = [...input.checkIns].sort(
    (a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt),
  );
  // Today's check-in first; failing that, one missed earlier and still
  // open, since it's still the thing to do. Never more than one row.
  const checkIn =
    byDue.find((item) => manilaDay(item.dueAt) === today) ??
    byDue.find(
      (item) =>
        item.completedAt === null && Date.parse(item.dueAt) < now.getTime(),
    );
  if (!checkIn) return doses;

  const done = checkIn.completedAt !== null;
  const dueToday = manilaDay(checkIn.dueAt) === today;
  return [
    ...doses,
    {
      id: checkIn.id,
      kind: "check-in",
      label: "Check-in",
      done: done ? 1 : 0,
      total: 1,
      note: done
        ? null
        : dueToday
          ? `Due ${clock.format(new Date(checkIn.dueAt))}`
          : `Was due ${wasDue(checkIn.dueAt, now)}`,
      href: done ? plan : `/recovery/check-in?pet=${petId}`,
    },
  ];
}
