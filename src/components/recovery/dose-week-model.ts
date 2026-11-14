import { manilaDay } from "@/lib/format/dates";
import type { Medication } from "@/lib/types/recovery";

/**
 * One dose on one day of the week grid:
 * - `given`: marked as given
 * - `due`: today's, not marked yet; the one cell that can be tapped
 * - `open`: an earlier day's that was never marked. Never called missed:
 *   the owner may simply not have marked it
 * - `ahead`: still to come
 * - `off`: the medicine doesn't run on this day
 */
export type DoseCellState = "given" | "due" | "open" | "ahead" | "off";

export interface DoseCell {
  /** The day, "YYYY-MM-DD". */
  date: string;
  /** The dose's time on that day, as the logs record it. */
  slot: string;
  state: DoseCellState;
}

export interface DoseWeekDay {
  date: string;
  /** "M", for the column head. */
  letter: string;
  /** "Monday", for screen readers. */
  name: string;
  isToday: boolean;
}

export interface DoseWeekRow {
  key: string;
  medicationId: string;
  /** Exactly as the owner entered it from the prescription. */
  medicationName: string;
  /** "08:00". */
  time: string;
  /** "8:00 AM". */
  timeLabel: string;
  cells: DoseCell[];
}

export interface DoseWeek {
  /** Monday to Sunday of the week today is in, in Manila. */
  days: DoseWeekDay[];
  /** One row per dose time of each medicine that runs this week. */
  rows: DoseWeekRow[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const addDays = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

/** "08:00" as "8:00 AM", "20:30" as "8:30 PM". */
export function formatDoseTime(time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  const half = hour < 12 ? "AM" : "PM";
  return `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, "0")} ${half}`;
}

/**
 * Lays this week's doses out as a grid: a row per dose time, a column
 * per day from Monday to Sunday. It only records what the owner marked;
 * it never says what to give or when.
 *
 * @param medications - The plan's medicines, exactly as entered.
 * @param given - The time of every dose marked as given, saved or (in the
 *   demo) marked on this screen.
 * @param now - The current time.
 * @returns The week's days and rows; no rows when no medicine runs this week.
 */
export function doseWeek({
  medications,
  given,
  now,
}: {
  medications: readonly Medication[];
  given: readonly { medicationId: string; scheduledFor: string }[];
  now: Date;
}): DoseWeek {
  const today = manilaDay(now);
  // Monday of today's week: getUTCDay is 0 for Sunday.
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -weekday);
  const days: DoseWeekDay[] = WEEKDAYS.map((name, index) => {
    const date = addDays(monday, index);
    return { date, letter: name[0], name, isToday: date === today };
  });
  const sunday = days[6].date;

  const marked = new Set(
    given.map(
      (dose) => `${dose.medicationId} ${Date.parse(dose.scheduledFor)}`,
    ),
  );

  const rows: DoseWeekRow[] = medications
    .filter(
      (medication) =>
        medication.startOn <= sunday &&
        (medication.endOn === null || medication.endOn >= monday),
    )
    .flatMap((medication) =>
      [...medication.doseTimes].sort().map((time) => ({
        key: `${medication.id} ${time}`,
        medicationId: medication.id,
        medicationName: medication.name,
        time,
        timeLabel: formatDoseTime(time),
        cells: days.map(({ date }): DoseCell => {
          const slot = `${date}T${time}:00+08:00`;
          const runs =
            medication.startOn <= date &&
            (medication.endOn === null || medication.endOn >= date);
          const state: DoseCellState = !runs
            ? "off"
            : marked.has(`${medication.id} ${Date.parse(slot)}`)
              ? "given"
              : date === today
                ? "due"
                : date < today
                  ? "open"
                  : "ahead";
          return { date, slot, state };
        }),
      })),
    );

  return { days, rows };
}
