import { z } from "zod";

import { manilaDay } from "@/lib/format/dates";

/*
 * When a recovery plan's check-ins happen. Owners pick how often and for
 * how long; check-ins fall on fixed Manila times (morning or evening), so
 * reminders arrive at a time owners can plan around.
 */

export const checkInFrequencySchema = z.enum([
  "daily",
  "twice_daily",
  "every_other_day",
]);
export type CheckInFrequency = z.infer<typeof checkInFrequencySchema>;

/** Morning or evening, for once-a-day and every-other-day check-ins. */
export const checkInTimeOfDaySchema = z.enum(["morning", "evening"]);
export type CheckInTimeOfDay = z.infer<typeof checkInTimeOfDaySchema>;

/** Manila times for each time of day. */
export const CHECK_IN_TIMES: Record<CheckInTimeOfDay, string> = {
  morning: "09:00",
  evening: "18:00",
};

/** How long a plan's check-ins last, in days. */
export const CHECK_IN_DAYS = [3, 5, 7, 14] as const;

export const checkInScheduleSchema = z.object({
  frequency: checkInFrequencySchema,
  timeOfDay: checkInTimeOfDaySchema,
  days: z.union(CHECK_IN_DAYS.map((days) => z.literal(days))),
});
export type CheckInSchedule = z.infer<typeof checkInScheduleSchema>;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * The due times of a plan's check-ins.
 *
 * The first is the first scheduled time at least half the result's
 * follow-up time from now (at least an hour), so "check in again in 24
 * hours" lands on tomorrow morning rather than two days later. The rest
 * follow on the chosen days and times until `days` days have passed.
 *
 * @param schedule - How often, when, and for how many days.
 * @param followUpHours - When the result said to check in again.
 * @param now - The current time.
 * @returns ISO times in Manila's offset, e.g. "2026-10-31T09:00:00+08:00", in order.
 */
export function checkInTimes(
  schedule: CheckInSchedule,
  followUpHours: number,
  now: Date,
): string[] {
  const earliest = now.getTime() + Math.max(1, followUpHours / 2) * HOUR_MS;
  const times =
    schedule.frequency === "twice_daily"
      ? [CHECK_IN_TIMES.morning, CHECK_IN_TIMES.evening]
      : [CHECK_IN_TIMES[schedule.timeOfDay]];
  const step = schedule.frequency === "every_other_day" ? 2 : 1;

  // Find the first slot, then keep the same rhythm from its day on.
  let firstDay = manilaDay(now);
  const slotsOn = (day: string) =>
    times.map((time) => `${day}T${time}:00+08:00`);
  while (!slotsOn(firstDay).some((slot) => Date.parse(slot) >= earliest)) {
    firstDay = addDays(firstDay, 1);
  }
  const lastDay = addDays(firstDay, schedule.days - 1);

  const result: string[] = [];
  for (let day = firstDay; day <= lastDay; day = addDays(day, step)) {
    result.push(...slotsOn(day).filter((slot) => Date.parse(slot) >= earliest));
  }
  return result;
}
