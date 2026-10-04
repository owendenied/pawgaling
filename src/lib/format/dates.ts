// Every date the app shows is in Manila time, whatever the device says.
const TIME_ZONE = "Asia/Manila";
const DAY_MS = 24 * 60 * 60 * 1000;

const calendarDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
}); // en-CA formats as YYYY-MM-DD
const weekdayDate = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
});
const fullDate = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  month: "short",
  day: "numeric",
  year: "numeric",
});
const clockTime = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Returns the Manila calendar date of a moment or a date string.
 *
 * @param value - A Date, an ISO timestamp, or a "YYYY-MM-DD" date.
 * @returns The date as "YYYY-MM-DD".
 */
export function manilaDay(value: Date | string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  return calendarDate.format(new Date(value));
}

/**
 * Counts whole calendar days from `now` to a date, in Manila time.
 *
 * @returns 0 for today, 1 for tomorrow, -1 for yesterday.
 */
export function daysFrom(now: Date, value: Date | string): number {
  const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);
  return Math.round((toUtc(manilaDay(value)) - toUtc(manilaDay(now))) / DAY_MS);
}

/**
 * Names a day the way people say it: "Today", "Tomorrow", "Yesterday",
 * or a short date like "Mon, Oct 12".
 */
export function formatDay(value: Date | string, now: Date): string {
  const days = daysFrom(now, value);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const day = manilaDay(value);
  return weekdayDate.format(new Date(`${day}T12:00:00+08:00`));
}

/** A day and time, e.g. "Tomorrow, 9:00 AM". */
export function formatDayAndTime(iso: string, now: Date): string {
  return `${formatDay(iso, now)}, ${clockTime.format(new Date(iso))}`;
}

/** A full date for records, e.g. "Mar 14, 2026". */
export function formatFullDate(day: string): string {
  return fullDate.format(new Date(`${day}T12:00:00+08:00`));
}

/** How far away something due is: "Due today", "Due in 7 days", "Overdue by 2 days". */
export function formatDueIn(value: Date | string, now: Date): string {
  const days = daysFrom(now, value);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `Due in ${days} days`;
  return days === -1 ? "Overdue by 1 day" : `Overdue by ${-days} days`;
}
