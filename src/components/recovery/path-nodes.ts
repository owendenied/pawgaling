import { daysFrom, formatDay, formatDayAndTime } from "@/lib/format/dates";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";

/** How a node on the recovery path looks and what it does. */
export type PathNodeState = "done" | "current" | "upcoming" | "skipped";

export interface PathNode {
  key: string;
  kind: "start" | "check-in" | "trophy";
  state: PathNodeState;
  /** Under the node: "Started", "Day 2", "All better". */
  label: string;
  /** A second line: the trend, "Skipped", or when it's due. */
  caption: string | null;
  /** The trend of a done check-in, for its caption's colour. */
  trend: "better" | "same" | "worse" | null;
  /** What a screen reader hears, e.g. "Day 2 check-in, done, better". */
  name: string;
  /** Where tapping the node goes; null for nodes that only show. */
  href: string | null;
}

const TRENDS = { better: "Better", same: "About the same", worse: "Worse" };

// The time part of "Tomorrow, 9:00 AM", for two check-ins on one day.
const clock = (iso: string, now: Date) =>
  formatDayAndTime(iso, now).split(", ").at(-1) ?? "";

/**
 * Lays a recovery plan out as a path: where it started, each check-in in
 * order, then the trophy. Done check-ins show their trend. The first open
 * check-in is the current node (the one the check-in screen answers,
 * early or late); an open check-in that a later, completed one has
 * passed is "skipped", never "missed". When nothing is left to answer,
 * the trophy becomes current.
 *
 * @param plan - The active plan.
 * @param checkIns - The plan's check-ins, in any order.
 * @param petId - For the links.
 * @param now - The current time.
 * @returns The nodes, first to last.
 */
export function pathNodes({
  plan,
  checkIns,
  petId,
  now,
}: {
  plan: Pick<RecoveryPlan, "startedOn" | "sourceCheckId">;
  checkIns: readonly CheckIn[];
  petId: string;
  now: Date;
}): PathNode[] {
  const sorted = [...checkIns].sort(
    (a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt),
  );
  const started = new Date(`${plan.startedOn}T12:00:00+08:00`);
  const dayOf = (checkIn: CheckIn) => daysFrom(started, checkIn.dueAt) + 1;
  const perDay = new Map<number, number>();
  for (const checkIn of sorted) {
    perDay.set(dayOf(checkIn), (perDay.get(dayOf(checkIn)) ?? 0) + 1);
  }
  const lastDone = sorted.findLastIndex((item) => item.completedAt !== null);
  const current = sorted.findIndex(
    (item, index) => item.completedAt === null && index > lastDone,
  );

  const startedOn = formatDay(plan.startedOn, now);
  const nodes: PathNode[] = [
    {
      key: "start",
      kind: "start",
      state: "done",
      label: "Started",
      caption: startedOn,
      trend: null,
      name: `Started ${startedOn}, done`,
      href: plan.sourceCheckId ? `/check/${plan.sourceCheckId}` : null,
    },
  ];

  sorted.forEach((checkIn, index) => {
    const day = dayOf(checkIn);
    // Twice-a-day plans have two check-ins a day: tell them apart by time.
    const label =
      (perDay.get(day) ?? 0) > 1
        ? `Day ${day}, ${clock(checkIn.dueAt, now)}`
        : `Day ${day}`;
    const base = { key: checkIn.id, kind: "check-in" as const, label };

    if (checkIn.completedAt !== null) {
      const trend = checkIn.result?.ai?.trend ?? null;
      nodes.push({
        ...base,
        state: "done",
        caption: trend ? TRENDS[trend] : null,
        trend,
        name: `${label} check-in, done${trend ? `, ${TRENDS[trend].toLowerCase()}` : ""}`,
        href: `/recovery/check-in/${checkIn.id}`,
      });
    } else if (index < lastDone) {
      nodes.push({
        ...base,
        state: "skipped",
        caption: "Skipped",
        trend: null,
        name: `${label} check-in, skipped`,
        href: null,
      });
    } else if (index === current) {
      const when = formatDayAndTime(checkIn.dueAt, now);
      const late = Date.parse(checkIn.dueAt) < now.getTime();
      nodes.push({
        ...base,
        state: "current",
        caption: late ? `Was due ${when}` : `Next check-in: ${when}`,
        trend: null,
        name: `${label} check-in, ${late ? `was due ${when}` : `due ${when}`}. Check in`,
        href: `/recovery/check-in?pet=${petId}`,
      });
    } else {
      const when = formatDay(checkIn.dueAt, now);
      nodes.push({
        ...base,
        state: "upcoming",
        caption: when,
        trend: null,
        name: `${label} check-in, coming up ${when}`,
        href: null,
      });
    }
  });

  nodes.push({
    key: "trophy",
    kind: "trophy",
    state: current === -1 ? "current" : "upcoming",
    label: "All better",
    caption: null,
    trend: null,
    name: "All better: mark the recovery as done",
    // The trophy opens a dialog rather than a page.
    href: null,
  });
  return nodes;
}

/** The path's zigzag, in px from the centre line, repeating. */
export const PATH_OFFSETS = [0, 44, 70, 44, 0, -44, -70, -44] as const;

/**
 * The sideways offset of the node at a place on the path.
 *
 * @param index - The node's place, from 0.
 * @returns Pixels from the centre line; negative is left.
 */
export function pathOffset(index: number): number {
  return PATH_OFFSETS[index % PATH_OFFSETS.length];
}
