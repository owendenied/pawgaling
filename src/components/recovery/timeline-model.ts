import { daysFrom, formatDay, formatDayAndTime } from "@/lib/format/dates";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";

/** How a stop on the healing timeline looks and what it does. */
export type StopState = "done" | "next" | "upcoming" | "skipped";

export type Trend = "better" | "same" | "worse";

export interface TimelineStop {
  key: string;
  kind: "start" | "check-in";
  state: StopState;
  /** The plan's day this stop falls on; the day it started is day 1. */
  day: number;
  /**
   * Where it sits along the track, from 0 (the start) to 1 (the last
   * check-in), on a narrow track (a phone).
   */
  position: number;
  /** The same on a wide track, which has room for more full-size stops. */
  positionWide: number;
  /**
   * Whether it's drawn full size with its labels on a narrow track. On a
   * plan with many check-ins only the ones that matter now are; the rest
   * are small dots.
   */
  prominent: boolean;
  /** The same on a wide track. */
  prominentWide: boolean;
  /** Under the track: "Day 2", or "Day 2, 9:00 AM" on a twice-a-day plan. */
  label: string;
  /** A second line: "Start", the trend, "Skipped" or "Next". */
  caption: string | null;
  /** The trend of a done check-in, for its glyph. */
  trend: Trend | null;
  /**
   * True for the check-in the owner has just come back from, if it was
   * finished in the last few minutes: its stop pops in.
   */
  fresh: boolean;
  /** What a screen reader hears, e.g. "Day 2 check-in, done, better". */
  name: string;
  /** Where tapping the stop goes; null for stops that only show. */
  href: string | null;
}

/** What the Next up card says. */
export type NextUp =
  | {
      kind: "check-in";
      /** "Day 4 check-in". */
      title: string;
      /** "Tomorrow, 9:00 AM". */
      when: string;
      /** True once its time has passed: "Was due …", never "missed". */
      late: boolean;
      href: string;
    }
  /** Every check-in is answered: the plan can end. */
  | { kind: "all-done" };

export interface Timeline {
  /** The start, then every check-in in order. */
  stops: TimelineStop[];
  /** Today's place: the pet stands here, and the track is solid up to it. */
  today: { day: number; position: number; positionWide: number };
  /** True when some day has two check-ins, so labels carry a time too. */
  twiceADay: boolean;
  /** The day of the last scheduled check-in. */
  lastDay: number;
  /** Real text for the track: "Day 3 of 4". */
  summary: string;
  nextUp: NextUp;
}

const TRENDS: Record<Trend, string> = {
  better: "Better",
  same: "About the same",
  worse: "Worse",
};

// Under a stop there's room for a word or two, so "About the same" is
// shortened there. A stop's name still says it in full.
const CAPTIONS: Record<Trend, string> = {
  better: "Better",
  same: "The same",
  worse: "Worse",
};

/*
 * How much a track can show. `roomy` is the most check-ins it draws full
 * size; a plan with more draws only the stops that matter now full size,
 * and the rest as dots, so it still fits without scrolling. `keyGap` is
 * the least room between two full-size neighbours, as a share of the
 * track: enough for their labels.
 */
export const NARROW_TRACK = { roomy: 3, keyGap: 0.3 } as const;
export const WIDE_TRACK = { roomy: 7, keyGap: 0.16 } as const;

// The least room between a dot and its neighbour, as a share of the track.
const MINOR_GAP = 0.05;

// How long a finished check-in counts as "just done".
const FRESH_MS = 10 * 60 * 1000;

// The time part of "Tomorrow, 9:00 AM", for two check-ins on one day.
const clock = (iso: string, now: Date) =>
  formatDayAndTime(iso, now).split(", ").at(-1) ?? "";

/**
 * Spreads stops along the track by their day, then nudges any that sit
 * too close apart, keeping their order. Time stays honest wherever there
 * is room; only crowded neighbours move.
 *
 * @param raw - Each stop's place by time alone, 0 to 1, in order.
 * @param prominent - Whether each stop is drawn full size.
 * @param keyGap - The least room between two full-size neighbours.
 * @returns The adjusted places, in the same order.
 */
export function spreadStops(
  raw: readonly number[],
  prominent: readonly boolean[],
  keyGap: number,
): number[] {
  if (raw.length === 0) return [];
  // The room each stop needs after the one before it.
  const need = raw.map((_, index): number =>
    index === 0
      ? 0
      : prominent[index] && prominent[index - 1]
        ? keyGap
        : MINOR_GAP,
  );
  const total = need.reduce((sum, gap) => sum + gap, 0);
  // More stops than the track can hold at full gaps: shrink every gap.
  const scale = total > 1 ? 1 / total : 1;

  const placed = [...raw];
  for (let index = 1; index < placed.length; index += 1) {
    placed[index] = Math.max(
      placed[index],
      placed[index - 1] + need[index] * scale,
    );
  }
  const last = placed.length - 1;
  placed[last] = Math.min(placed[last], 1);
  for (let index = last - 1; index >= 0; index -= 1) {
    placed[index] = Math.min(
      placed[index],
      placed[index + 1] - need[index + 1] * scale,
    );
  }
  return placed.map((value) => Math.min(Math.max(value, 0), 1));
}

/**
 * Lays a recovery plan out on a time scale: where it started, each
 * check-in on its real day, and where today is. Done check-ins show their
 * trend. The first open check-in is the next stop (the one the check-in
 * screen answers, early or late); an open check-in that a later, completed
 * one has passed is "skipped", never "missed".
 *
 * @param plan - The active plan.
 * @param checkIns - The plan's check-ins, in any order.
 * @param petId - For the links.
 * @param now - The current time.
 * @param justDoneId - The check-in whose result the owner has just come
 *   back from, if any. Its stop pops in when it was finished recently.
 * @returns The stops, today's place and what's next.
 */
export function healingTimeline({
  plan,
  checkIns,
  petId,
  now,
  justDoneId,
}: {
  plan: Pick<RecoveryPlan, "startedOn" | "sourceCheckId">;
  checkIns: readonly CheckIn[];
  petId: string;
  now: Date;
  justDoneId?: string;
}): Timeline {
  const sorted = [...checkIns].sort(
    (a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt),
  );
  const started = new Date(`${plan.startedOn}T12:00:00+08:00`);
  const dayOf = (value: Date | string) => daysFrom(started, value) + 1;
  const perDay = new Map<number, number>();
  for (const checkIn of sorted) {
    const day = dayOf(checkIn.dueAt);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const lastDone = sorted.findLastIndex((item) => item.completedAt !== null);
  const next = sorted.findIndex(
    (item, index) => item.completedAt === null && index > lastDone,
  );
  // On a long plan: the newest answer, the next one and the last.
  const matters = (index: number) =>
    index === lastDone || index === next || index === sorted.length - 1;
  const checkInHref = `/recovery/check-in?pet=${petId}`;

  const startedOn = formatDay(plan.startedOn, now);
  const stops: Omit<TimelineStop, "position" | "positionWide">[] = [
    {
      key: "start",
      kind: "start",
      state: "done",
      day: 1,
      prominent: true,
      prominentWide: true,
      label: "Day 1",
      // Short, so it stays clear of the next stop's caption on a phone.
      caption: "Start",
      trend: null,
      fresh: false,
      name: `Started ${startedOn}, done`,
      href: plan.sourceCheckId ? `/check/${plan.sourceCheckId}` : null,
    },
  ];
  let nextUp: NextUp = { kind: "all-done" };

  sorted.forEach((checkIn, index) => {
    const day = dayOf(checkIn.dueAt);
    // Twice-a-day plans have two check-ins a day: tell them apart by time.
    const label =
      (perDay.get(day) ?? 0) > 1
        ? `Day ${day}, ${clock(checkIn.dueAt, now)}`
        : `Day ${day}`;
    const base = {
      key: checkIn.id,
      kind: "check-in" as const,
      day,
      label,
      fresh: false,
      prominent: sorted.length <= NARROW_TRACK.roomy || matters(index),
      prominentWide: sorted.length <= WIDE_TRACK.roomy || matters(index),
    };

    if (checkIn.completedAt !== null) {
      const trend = checkIn.result?.ai?.trend ?? null;
      const age = now.getTime() - Date.parse(checkIn.completedAt);
      stops.push({
        ...base,
        state: "done",
        caption: trend ? CAPTIONS[trend] : "Done",
        trend,
        fresh: checkIn.id === justDoneId && age >= 0 && age <= FRESH_MS,
        name: `${label} check-in, done${trend ? `, ${TRENDS[trend].toLowerCase()}` : ""}`,
        href: `/recovery/check-in/${checkIn.id}`,
      });
    } else if (index < lastDone) {
      stops.push({
        ...base,
        state: "skipped",
        caption: "Skipped",
        trend: null,
        name: `${label} check-in, skipped`,
        href: null,
      });
    } else if (index === next) {
      const when = formatDayAndTime(checkIn.dueAt, now);
      const late = Date.parse(checkIn.dueAt) < now.getTime();
      stops.push({
        ...base,
        state: "next",
        caption: "Next",
        trend: null,
        name: `${label} check-in, ${late ? `was due ${when}` : `due ${when}`}. Check in`,
        href: checkInHref,
      });
      nextUp = {
        kind: "check-in",
        title: `${label} check-in`,
        when,
        late,
        href: checkInHref,
      };
    } else {
      const when = formatDay(checkIn.dueAt, now);
      stops.push({
        ...base,
        state: "upcoming",
        caption: null,
        trend: null,
        name: `${label} check-in, coming up ${when}`,
        href: null,
      });
    }
  });

  // The scale runs from day 1 to the last check-in's day.
  const lastDay = Math.max(1, ...stops.map((stop) => stop.day));
  const span = Math.max(lastDay - 1, 1);
  const raw = stops.map((stop) => (stop.day - 1) / span);
  const narrow = spreadStops(
    raw,
    stops.map((stop) => stop.prominent),
    NARROW_TRACK.keyGap,
  );
  const wide = spreadStops(
    raw,
    stops.map((stop) => stop.prominentWide),
    WIDE_TRACK.keyGap,
  );

  // Today sits between the stops around it, by the same adjusted scale.
  const todayDay = Math.max(1, dayOf(now));
  const todayRaw = Math.min((todayDay - 1) / span, 1);
  const todayOn = (placed: readonly number[]) => {
    for (let index = 0; index < raw.length; index += 1) {
      if (todayRaw <= raw[index]) {
        const before = index === 0 ? index : index - 1;
        const width = raw[index] - raw[before];
        return width === 0
          ? placed[index]
          : placed[before] +
              ((todayRaw - raw[before]) / width) *
                (placed[index] - placed[before]);
      }
    }
    return placed.at(-1) ?? 0;
  };

  return {
    stops: stops.map((stop, index) => ({
      ...stop,
      position: narrow[index],
      positionWide: wide[index],
    })),
    today: {
      day: todayDay,
      position: todayOn(narrow),
      positionWide: todayOn(wide),
    },
    twiceADay: [...perDay.values()].some((count) => count > 1),
    lastDay,
    summary:
      todayDay <= lastDay ? `Day ${todayDay} of ${lastDay}` : `Day ${todayDay}`,
    nextUp,
  };
}
