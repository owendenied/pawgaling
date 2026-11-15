import {
  DEFAULT_LANGUAGE,
  touches,
  type Language,
  type PartOfDay,
} from "@/lib/copy/touches";

// The room follows the time in Manila, whatever the device says.
const TIME_ZONE = "Asia/Manila";

const clock = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});
const weekdayFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  weekday: "long",
});
const timeFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

/** Minutes since midnight in Manila, 0–1439. */
function manilaMinutes(now: Date): number {
  const parts = clock.formatToParts(now);
  const part = (type: "hour" | "minute") =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return (part("hour") % 24) * 60 + part("minute");
}

/** The three skies the living-room window can show. */
export type Sky = "morning" | "golden" | "night";

/**
 * Which sky the window shows, Manila time: morning from 5:30 AM (around
 * sunrise), golden hour from 3:30 PM, and night from 6 PM, when the
 * greeting turns to "Magandang gabi".
 *
 * @param now - The current time.
 * @returns The sky.
 */
export function skyAt(now: Date): Sky {
  const minutes = manilaMinutes(now);
  if (minutes >= 5 * 60 + 30 && minutes < 15 * 60 + 30) return "morning";
  if (minutes >= 15 * 60 + 30 && minutes < 18 * 60) return "golden";
  return "night";
}

/**
 * The greeting for the time of day in Manila: morning from 5 AM
 * ("Magandang umaga"), afternoon from noon ("Magandang hapon") and
 * evening from 6 PM ("Magandang gabi"), or the same in plain English.
 *
 * @param now - The current time.
 * @param firstName - The owner's first name, when the account has one.
 * @param language - With Filipino touches, or plain English.
 * @returns e.g. "Magandang hapon, Kier", or the greeting alone.
 */
export function greeting(
  now: Date,
  firstName: string | null,
  language: Language = DEFAULT_LANGUAGE,
): string {
  const hour = Math.floor(manilaMinutes(now) / 60);
  const part: PartOfDay =
    hour >= 5 && hour < 12
      ? "morning"
      : hour >= 12 && hour < 18
        ? "afternoon"
        : "evening";
  const words = touches.greeting(language, part);
  return firstName ? `${words}, ${firstName}` : words;
}

/**
 * The day and time in Manila, for the top of the room on desktop.
 *
 * @param now - The current time.
 * @returns e.g. "Tuesday · 5:42 PM in Manila".
 */
export function manilaDayAndTime(now: Date): string {
  return `${weekdayFormat.format(now)} · ${timeFormat.format(now)} in Manila`;
}
