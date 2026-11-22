import Link from "next/link";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { StreakIcon } from "@/components/icons/place-icons";
import {
  healingTimeline,
  type TimelineStop,
} from "@/components/recovery/timeline-model";
import { buttonVariants } from "@/components/ui/button";
import { Tick } from "@/components/ui/option-card";
import type { HomeAction } from "@/lib/home/status";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

const DOT: Record<TimelineStop["state"], string> = {
  done: "border-calamansi bg-calamansi text-ink",
  next: "border-ube bg-snow",
  upcoming: "border-line-edge bg-snow",
  skipped: "border-line bg-cloud",
};

/**
 * Home's state card while a recovery plan is running: the plan itself,
 * so it is never hidden behind a link. It says what the plan is for (with
 * its urgency, the only allowed way: icon, label and colour), where it
 * stands ("Day 3 of 4" with a row of the plan's days), what's next, and
 * the care streak, labelled in words. One button: the check-in when it's
 * due, otherwise the plan.
 */
export function RecoveryCard({
  plan,
  checkIns,
  petId,
  action,
  streak,
  now,
}: {
  plan: RecoveryPlan;
  checkIns: readonly CheckIn[];
  petId: string;
  action: HomeAction;
  /** Days in a row with every dose given. */
  streak: number;
  now: Date;
}) {
  const timeline = healingTimeline({ plan, checkIns, petId, now });
  const { nextUp } = timeline;
  const opensPlan = action.href.startsWith("/recovery?");

  return (
    <section
      aria-labelledby="home-recovery"
      className="rounded-card border-2 border-line bg-snow p-5 lg:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <UrgencyBadge urgency={plan.urgency} />
        {streak > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mango-tint px-3 py-1 text-[14px] font-bold text-mango-ink tabular-nums">
            <StreakIcon aria-hidden className="size-4" strokeWidth={2.4} />
            {streak}-day care streak
          </span>
        )}
      </div>

      <h2 id="home-recovery" className="mt-3 type-section text-ink">
        {plan.title}
      </h2>

      {/* The plan's days, as a row of stops; "Day 3 of 4" is real text. */}
      <div className="mt-4 flex items-center gap-3">
        <ol
          aria-label="Check-ins"
          className="relative flex flex-1 items-center justify-between"
        >
          <span
            aria-hidden
            className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line"
          />
          {timeline.stops.map((stop) => (
            <li
              key={stop.key}
              className={cn(
                "relative flex size-6 items-center justify-center rounded-full border-[3px]",
                DOT[stop.state],
              )}
            >
              {stop.state === "done" && <Tick className="size-3.5" />}
              <span className="sr-only">{stop.name}</span>
            </li>
          ))}
        </ol>
        <p className="shrink-0 font-heading text-[16px] font-semibold text-ink tabular-nums">
          {timeline.summary}
        </p>
      </div>

      <p className="mt-4 type-body">
        {nextUp.kind === "check-in"
          ? nextUp.late
            ? `${nextUp.title} was due ${nextUp.when}. Do it when you can.`
            : `${nextUp.title}: ${nextUp.when}`
          : "Every check-in is done. Mark the recovery as done when you're ready."}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          href={action.href}
          className={buttonVariants({
            size: "lg",
            className: "w-full sm:w-auto sm:min-w-48",
          })}
        >
          {action.label}
        </Link>
        {!opensPlan && (
          <Link
            href={`/recovery?pet=${petId}`}
            className="self-center rounded-lg px-2 py-2 text-[15px] font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            See the plan
          </Link>
        )}
      </div>
    </section>
  );
}
