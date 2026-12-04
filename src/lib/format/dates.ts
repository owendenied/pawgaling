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

/** A time of day in Manila, e.g. "9:00 AM". */
export function formatTime(iso: string): string {
  return clockTime.format(new Date(iso));
}

/** A day and time, e.g. "Tomorrow, 9:00 AM". */
export function formatDayAndTime(iso: string, now: Date): string {
  return `${formatDay(iso, now)}, ${clockTime.format(new Date(iso))}`;
}

/** A full date for records, e.g. "Mar 14, 2026". */
export function formatFullDate(day: string): string {
  return fullDate.format(new Date(`${day}T12:00:00+08:00`));
}

/**
 * A full date and time for documents read later, like the vet summary,
 * where "Yesterday" would go stale: e.g. "Mar 14, 2026, 9:00 AM".
 */
export function formatFullDateAndTime(iso: string): string {
  return `${formatFullDate(manilaDay(iso))}, ${clockTime.format(new Date(iso))}`;
}

/** How far away something due is: "Due today", "Due in 7 days", "Overdue by 2 days". */
export function formatDueIn(value: Date | string, now: Date): string {
  const days = daysFrom(now, value);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `Due in ${days} days`;
  return days === -1 ? "Overdue by 1 day" : `Overdue by ${-days} days`;
}

/** A pet's age in plain words, e.g. "3 years" or "5 months". */
export function formatAge(birthDate: string, now: Date): string {
  const [year, month, day] = birthDate.split("-").map(Number);
  const [nowYear, nowMonth, nowDay] = manilaDay(now).split("-").map(Number);
  const months = Math.max(
    0,
    (nowYear - year) * 12 + (nowMonth - month) - (nowDay < day ? 1 : 0),
  );
  if (months < 12) return months === 1 ? "1 month" : `${months} months`;
  const years = Math.floor(months / 12);
  return years === 1 ? "1 year" : `${years} years`;
}

/**
 * Counts the days in a row, up to today, on which every dose was given.
 * Today only counts once its doses are in, so the streak never shows a
 * miss before the day is over.
 *
 * @param givenAt - When each dose was given.
 * @param dosesPerDay - How many doses the prescription has per day.
 * @param now - The current time.
 * @returns The number of days in the streak.
 */
export function doseStreak(
  givenAt: readonly string[],
  dosesPerDay: number,
  now: Date,
): number {
  const perDay = new Map<string, number>();
  for (const time of givenAt) {
    const day = manilaDay(time);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const complete = (offset: number) =>
    (perDay.get(manilaDay(new Date(now.getTime() + offset * DAY_MS))) ?? 0) >=
    dosesPerDay;

  let offset = complete(0) ? 0 : -1;
  let streak = 0;
  while (complete(offset)) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}
