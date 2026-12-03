import Link from "next/link";
import type { ReactNode } from "react";

import { UrgencyNote } from "@/components/design/urgency-note";
import { statusCopy } from "@/components/home/status-card";
import { HealingTrack } from "@/components/recovery/healing-timeline";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { buttonVariants } from "@/components/ui/button";
import {
  statusUrgency,
  type HomeAction,
  type HomeStatus,
} from "@/lib/home/status";
import type { CheckIn } from "@/lib/types/recovery";

const LINK =
  "rounded-md text-[15px] font-extrabold text-ube-ink underline underline-offset-4 decoration-ube-tint-edge outline-hidden hover:decoration-ube-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// "Wed, Dec 3", in Manila time like the rest of the app.
const TODAY = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "Asia/Manila",
});

/** "Day 3 of 4" with the total in the faint tone; anything else as is. */
function DayCount({ summary }: { summary: string }) {
  const match = /^(Day \d+)( of \d+)$/.exec(summary);
  return (
    <p className="mt-1 font-heading text-[52px] leading-[0.95] font-semibold tracking-[-0.02em] text-ink tabular-nums lg:text-[74px]">
      {match ? (
        <>
          {match[1]}
          <span className="text-paper-faint">{match[2]}</span>
        </>
      ) : (
        summary
      )}
    </p>
  );
}

/**
 * Today's panel: what's going on with the pet, said once, with the one
 * thing to do. While a recovery plan runs, it is the plan (its day, the
 * healing track, its urgency with the next check-in, one button);
 * otherwise the latest check or a calm day. `children` carries what
 * follows (the daily check, today's doses, what's coming up).
 *
 * Desktop docks it as a white panel beside the stage (the shell centres
 * its row and dock on the stage from `data-today-panel`); phones show it
 * as a white sheet under the pet.
 */
export function TodayPanel({
  status,
  action,
  checkIns,
  petId,
  name,
  now,
  children,
}: {
  status: HomeStatus;
  action: HomeAction;
  checkIns: readonly CheckIn[];
  petId: string;
  name: string;
  now: Date;
  children?: ReactNode;
}) {
  const urgency = statusUrgency(status);
  const plan = status.kind === "recovering" ? status.plan : null;
  const timeline = plan
    ? healingTimeline({ plan, checkIns, petId, now })
    : null;
  const { headline, detail } = statusCopy(status, name, now);
  const opensPlan = action.href.startsWith("/recovery?");

  // The note under the urgency: the next check-in while recovering (a
  // missed one gets a gentle nudge, never a scolding).
  const next =
    timeline?.nextUp.kind === "check-in"
      ? timeline.nextUp.late
        ? `${timeline.nextUp.title} was due ${timeline.nextUp.when}. Do it when you can.`
        : `${timeline.nextUp.title}: ${timeline.nextUp.when}`
      : plan
        ? "Every check-in is done. Mark the recovery as done when you're ready."
        : detail;

  return (
    <aside
      data-today-panel
      aria-label="Today"
      className="relative z-20 rounded-t-[30px] bg-snow px-5 pt-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] shadow-[0_-18px_40px_-22px_rgb(43_40_64/0.4)] lg:fixed lg:top-4 lg:right-4 lg:bottom-4 lg:mt-0 lg:w-[452px] lg:overflow-y-auto lg:rounded-[32px] lg:px-8 lg:pt-7 lg:pb-8 lg:shadow-[0_34px_70px_-30px_rgb(43_40_64/0.35)]"
    >
      <span
        aria-hidden
        className="mx-auto mb-3 block h-[5px] w-10 rounded-full bg-paper-line lg:hidden"
      />
      <p className="hidden font-heading text-[17px] font-semibold text-ink lg:block">
        Today{" "}
        <span className="font-body font-semibold text-paper-muted">
          {TODAY.format(now)}
        </span>
      </p>

      <section aria-labelledby="today-state" className="lg:mt-8">
        {plan && timeline ? (
          <>
            <p className="truncate text-[12px] font-extrabold tracking-[0.1em] text-paper-muted uppercase">
              Recovery · {plan.title}
            </p>
            <h2 id="today-state" className="sr-only">
              {headline}
            </h2>
            <DayCount summary={timeline.summary} />
            <HealingTrack timeline={timeline} className="mt-4" />
          </>
        ) : (
          <>
            <p className="text-[12px] font-extrabold tracking-[0.1em] text-paper-muted uppercase">
              {status.kind === "check" ? "Latest check" : "Today"}
            </p>
            <h2
              id="today-state"
              className="mt-1.5 font-heading text-[30px] leading-[1.05] font-semibold text-ink lg:text-[40px]"
            >
              {headline}
            </h2>
          </>
        )}

        {urgency ? (
          <UrgencyNote urgency={urgency} detail={next} className="mt-4" />
        ) : (
          next && <p className="mt-2 type-body">{next}</p>
        )}
        {status.kind === "calm" && (
          <p className="mt-1 type-body">
            Something seems off? A check takes a few minutes.
          </p>
        )}

        <Link
          href={action.href}
          className={buttonVariants({ size: "lg", className: "mt-4 w-full" })}
        >
          {action.label}
        </Link>
        {plan && !opensPlan && (
          <p className="mt-3 text-center">
            <Link href={`/recovery?pet=${petId}`} className={LINK}>
              See the plan
            </Link>
          </p>
        )}
      </section>

      {children && (
        <div className="mt-8 flex flex-col gap-6 border-t-[1.5px] border-paper-line pt-6">
          {children}
        </div>
      )}
    </aside>
  );
}
