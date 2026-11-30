import Link from "next/link";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { HealingTrack } from "@/components/recovery/healing-timeline";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { buttonVariants } from "@/components/ui/button";
import type { HomeAction } from "@/lib/home/status";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";

/**
 * Home's state card while a recovery plan is running: the plan itself,
 * so it is never hidden behind a link. It says what the plan is for (with
 * its urgency, the only allowed way: icon, label and colour), where it
 * stands ("Day 3 of 4" beside the same healing track the Recovery
 * screen draws, small) and what's next.
 * (The care streak lives in the pet's room above, not on this card.) One
 * button: the check-in when it's
 * due, otherwise the plan.
 */
/** A small clock before the next check-in's time. */
function ClockGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className="size-5 shrink-0 text-ube"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function RecoveryCard({
  plan,
  checkIns,
  petId,
  action,
  now,
}: {
  plan: RecoveryPlan;
  checkIns: readonly CheckIn[];
  petId: string;
  action: HomeAction;
  now: Date;
}) {
  const timeline = healingTimeline({ plan, checkIns, petId, now });
  const { nextUp } = timeline;
  const opensPlan = action.href.startsWith("/recovery?");

  return (
    <section aria-labelledby="home-recovery" className="surface p-5 lg:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="home-recovery" className="type-section text-ink">
          {plan.title}
        </h2>
        {/* "Day 3 of 4" is real text, beside the plan it counts. */}
        <p className="shrink-0 rounded-full bg-ube-tint px-3 py-1 font-heading text-[15px] font-semibold text-ube-ink tabular-nums">
          {timeline.summary}
        </p>
      </div>
      <div className="mt-2.5">
        <UrgencyBadge urgency={plan.urgency} />
      </div>

      {/* The plan as Recovery draws it, small. */}
      <HealingTrack timeline={timeline} className="mt-5" />

      <p className="mt-4 flex items-center gap-2 type-body">
        <ClockGlyph />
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
