import { manilaDay } from "@/lib/format/dates";
import type { DoseLog, Medication } from "@/lib/types/recovery";

// A year of days is far more than any plan runs; it only bounds the loop.
const MAX_DAYS = 366;

/**
 * The Manila calendar date a number of days from another.
 *
 * @param day - "YYYY-MM-DD".
 * @param days - How many days to move; negative goes back.
 * @returns The other date, "YYYY-MM-DD".
 */
function shiftDay(day: string, days: number): string {
  // Noon in Manila, so moving whole days never crosses a date line.
  const noon = Date.parse(`${day}T12:00:00+08:00`);
  return manilaDay(new Date(noon + days * 24 * 60 * 60 * 1000));
}

/** Whether a medicine is meant to be given on a Manila date. */
export function takenOn(
  medication: Pick<Medication, "startOn" | "endOn">,
  day: string,
): boolean {
  return (
    medication.startOn <= day &&
    (medication.endOn === null || medication.endOn >= day)
  );
}

/**
 * How many of a medicine's doses for a Manila date are marked as given.
 * A dose counts on the day it was scheduled for, as on the recovery plan,
 * and a dose marked twice counts once.
 */
export function givenOn(
  medication: Pick<Medication, "id" | "doseTimes">,
  doseLogs: readonly Pick<DoseLog, "medicationId" | "scheduledFor">[],
  day: string,
): number {
  const slots = new Set(
    doseLogs
      .filter(
        (log) =>
          log.medicationId === medication.id &&
          manilaDay(log.scheduledFor) === day,
      )
      .map((log) => Date.parse(log.scheduledFor)),
  );
  return Math.min(slots.size, medication.doseTimes.length);
}

/**
 * Home's streak, the "araw" on the badge: the days in a row, up to today,
 * on which every dose of every medicine due that day was given. It reads
 * only the plan's existing medicines and dose marks, so it needs nothing
 * new saved.
 *
 * A day counts when every dose due was given, or when the daily check was
 * answered, so a pet with no medicine can keep a streak too. Today joins
 * the streak once it counts, and until then the streak runs to yesterday,
 * so it never looks broken while the day is still going. A day with
 * neither ends the streak: it counts care given, not days passed. With no
 * streak the badge stays hidden rather than showing zero.
 *
 * @param input - The active plan's medicines, their dose marks, and the days
 *   with a daily check answered.
 * @param now - The current time.
 * @returns The number of days, 0 when there's no streak.
 */
export function careStreak(
  input: {
    medications: readonly Medication[];
    doseLogs: readonly DoseLog[];
    /** Manila days with a daily check answered. */
    checkedDays?: ReadonlySet<string>;
  },
  now: Date,
): number {
  const { medications, doseLogs, checkedDays } = input;
  const complete = (day: string) => {
    if (checkedDays?.has(day)) return true;
    const due = medications.filter((medication) => takenOn(medication, day));
    return (
      due.length > 0 &&
      due.every(
        (medication) =>
          givenOn(medication, doseLogs, day) >= medication.doseTimes.length,
      )
    );
  };

  const today = manilaDay(now);
  let day = complete(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (streak < MAX_DAYS && complete(day)) {
    streak += 1;
    day = shiftDay(day, -1);
  }
  return streak;
}
