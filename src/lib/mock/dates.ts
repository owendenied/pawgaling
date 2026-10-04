// Manila is UTC+8 all year (no daylight saving), so a fixed offset is exact.
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns the calendar date in Manila a number of days from `now`, so mock
 * data stays current instead of drifting into the past.
 *
 * @param now - The reference time.
 * @param days - Days to add; negative for the past.
 * @returns A date like "2026-10-04".
 */
export function manilaDate(now: Date, days = 0): string {
  return new Date(now.getTime() + MANILA_OFFSET_MS + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * Returns a Manila date and time a number of days from `now`.
 *
 * @param now - The reference time.
 * @param days - Days to add; negative for the past.
 * @param time - Local time as "HH:MM".
 * @returns A timestamp like "2026-10-04T09:00:00+08:00".
 */
export function manilaDateTime(now: Date, days: number, time: string): string {
  return `${manilaDate(now, days)}T${time}:00+08:00`;
}
