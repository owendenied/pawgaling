import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Minus,
  X,
  type LucideIcon,
} from "lucide-react";

import type {
  Timeline,
  TimelineStop,
  Trend,
} from "@/components/recovery/timeline-model";
import { cn } from "@/lib/utils";

const TREND_ICON: Record<Trend, LucideIcon> = {
  better: ArrowUp,
  same: Minus,
  worse: ArrowDown,
};

type Item =
  { kind: "stop"; stop: TimelineStop; today: boolean } | { kind: "today" };

/**
 * The stops a track shows: the start, the check-ins that matter now and
 * today's place between them. On a long plan the minor check-ins drop
 * out (the plan screen lists them all), so the track never crowds.
 */
function trackItems(timeline: Timeline): Item[] {
  const { stops, today } = timeline;
  const last = stops.at(-1);
  const shown = stops.filter(
    (stop, index) => index === 0 || stop === last || stop.prominent,
  );
  const items: Item[] = [];
  let placed = false;
  for (const stop of shown) {
    if (!placed && stop.day === today.day) {
      items.push({ kind: "stop", stop, today: true });
      placed = true;
      continue;
    }
    if (!placed && stop.day > today.day) {
      items.push({ kind: "today" });
      placed = true;
    }
    items.push({ kind: "stop", stop, today: false });
  }
  if (!placed) items.push({ kind: "today" });
  return items;
}

function label(item: Item): string {
  if (item.kind === "today" || item.today) return "Today";
  const { stop } = item;
  if (stop.kind === "start") return "Started";
  if (stop.state === "skipped") return "Skipped";
  if (stop.state === "done" && stop.caption) return stop.caption;
  return `Day ${stop.day}`;
}

function Dot({ item }: { item: Item }) {
  const base =
    "relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full [&_svg]:size-4 [&_svg]:stroke-[2.6]";
  const ring = (
    <span
      className={cn(
        base,
        "bg-snow text-ube shadow-[0_0_0_3px_var(--color-ube)]",
      )}
    >
      <span className="size-2.5 rounded-full bg-ube" />
    </span>
  );
  if (item.kind === "today") return ring;
  const { stop } = item;
  if (stop.state === "done") {
    const Icon =
      stop.kind === "start" || !stop.trend ? Check : TREND_ICON[stop.trend];
    return (
      <span className={cn(base, "bg-ube text-white")}>
        <Icon aria-hidden />
      </span>
    );
  }
  if (item.today) return ring;
  return (
    <span
      className={cn(
        base,
        "bg-snow text-paper-faint shadow-[inset_0_0_0_2px_var(--color-paper-line)]",
      )}
    >
      {stop.state === "skipped" ? (
        <X aria-hidden />
      ) : (
        <CalendarDays aria-hidden className="size-[15px]!" />
      )}
    </span>
  );
}

/**
 * Today's healing track: the recovery from its start to its last
 * check-in, solid ube up to today (ringed) and dotted ahead, each stop
 * labelled under it ("Started", the trend of a check-in, "Today",
 * "Day 4"). Trends and states are shapes too (a tick, an arrow, a
 * calendar), never colour alone. Screen readers get the stops as a list
 * with their full names.
 */
export function TodayTrack({
  timeline,
  className,
}: {
  timeline: Timeline;
  className?: string;
}) {
  const items = trackItems(timeline);
  const todayAt = items.findIndex(
    (item) => item.kind === "today" || item.today,
  );
  return (
    <div className={cn("pb-7", className)}>
      <ol aria-label="Recovery timeline" className="relative flex items-center">
        {items.map((item, index) => (
          <li
            key={item.kind === "today" ? "today" : item.stop.key}
            aria-current={
              item.kind === "today" || item.today ? "step" : undefined
            }
            className={cn("flex items-center", index > 0 && "flex-1")}
          >
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  "mx-1 h-1.5 flex-1 rounded-full",
                  index <= todayAt
                    ? "bg-ube"
                    : "bg-[repeating-linear-gradient(90deg,var(--color-paper-line)_0_6px,transparent_6px_11px)]",
                )}
              />
            )}
            <span className="relative">
              <Dot item={item} />
              <span
                aria-hidden
                className={cn(
                  "absolute top-full mt-2 text-[12.5px] font-extrabold whitespace-nowrap",
                  index === 0
                    ? "left-0"
                    : index === items.length - 1
                      ? "right-0"
                      : "left-1/2 -translate-x-1/2",
                  item.kind === "today" || item.today
                    ? "text-ube-ink"
                    : "text-paper-muted",
                )}
              >
                {label(item)}
              </span>
              <span className="sr-only">
                {item.kind === "today"
                  ? "Today"
                  : item.today
                    ? `Today: ${item.stop.name}`
                    : item.stop.name}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
