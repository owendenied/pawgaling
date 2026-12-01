/** How long the owner counts for. Half a minute keeps it easy to do well. */
export const BREATH_COUNT_SECONDS = 30;

/**
 * Turns a tapped count into breaths a minute.
 *
 * @param taps - One tap per breath, counted for `seconds`.
 * @param seconds - How long the count ran.
 * @returns Breaths a minute, rounded.
 */
export function breathsPerMinute(
  taps: number,
  seconds: number = BREATH_COUNT_SECONDS,
): number {
  if (seconds <= 0) return 0;
  return Math.round((taps * 60) / seconds);
}

/**
 * A pet's age in whole months, for rules that leave young pets out.
 * Birth dates may be estimates, so this is "about" by nature.
 *
 * @param birthDate - YYYY-MM-DD.
 * @param now - The current time.
 * @returns Whole months, never below 0.
 */
export function ageInMonths(birthDate: string, now: Date): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  let months =
    (now.getUTCFullYear() - year) * 12 + (now.getUTCMonth() + 1 - month);
  if (now.getUTCDate() < day) months -= 1;
  return Math.max(0, months);
}
