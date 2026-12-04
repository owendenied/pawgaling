import Link from "next/link";
import type { ReactNode } from "react";

import { UrgencyNote } from "@/components/design/urgency-note";
import { statusCopy } from "@/components/home/status-card";
import { healingTimeline } from "@/components/recovery/timeline-model";
import { buttonVariants } from "@/components/ui/button";
import { formatDay } from "@/lib/format/dates";
import {
  statusUrgency,
  type HomeAction,
  type HomeStatus,
} from "@/lib/home/status";
import type { CheckIn } from "@/lib/types/recovery";

import { Panel, PANEL_SECTION } from "./panel";
import { TodayTrack } from "./today-track";

const LINK =
  "rounded-md text-[15px] font-extrabold text-ube-ink underline underline-offset-4 decoration-ube-tint-edge outline-hidden hover:decoration-ube-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// "Wed, Dec 3", in Manila time like the rest of the app.
const TODAY = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "Asia/Manila",
});

// "since Tue, Dec 1", or "since yesterday" for a plan that just began.
function since(day: string, now: Date): string {
  const named = formatDay(day, now);
  return named === "Today" || named === "Yesterday"
    ? named.toLowerCase()
    : named;
}

/** "Day 3 of 4" with the total in the faint tone; anything else as is. */
function DayCount({ summary }: { summary: string }) {
  const match = /^(Day \d+)( of \d+)$/.exec(summary);
  return (
    <p className="font-heading text-[52px] leading-[0.95] font-semibold tracking-[-0.02em] text-ink tabular-nums lg:text-[74px]">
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
 * Desktop docks it as the white panel beside the stage; phones show it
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
        : `${timeline.nextUp.title} · ${timeline.nextUp.when}`
      : plan
        ? "Every check-in is done. Mark the recovery as done when you're ready."
        : detail;

  return (
    <Panel label="Today">
      <div className="hidden items-baseline justify-between gap-3 lg:flex">
        <h2 className={PANEL_SECTION}>Today</h2>
        <span className="text-[15px] font-semibold text-paper-muted">
          {TODAY.format(now)}
        </span>
      </div>

      <section aria-labelledby="today-state" className="lg:mt-9">
        {plan && timeline ? (
          <>
            <h2 id="today-state" className="sr-only">
              {headline}
            </h2>
            <DayCount summary={timeline.summary} />
            <p className="mt-2.5 text-[14px] font-bold text-paper-muted">
              {plan.title} · since {since(plan.startedOn, now)}
            </p>
            <TodayTrack timeline={timeline} className="mt-4" />
          </>
        ) : (
          <h2
            id="today-state"
            className="font-heading text-[30px] leading-[1.08] font-semibold tracking-[-0.01em] text-ink lg:text-[34px]"
          >
            {headline}
          </h2>
        )}

        {urgency ? (
          <UrgencyNote
            urgency={urgency}
            detail={next}
            className={plan ? "mt-4" : "mt-3"}
          />
        ) : (
          <p className="mt-2 type-body">
            {next}
            {status.kind === "calm" &&
              `${next ? " " : ""}Something seems off? A check takes a few minutes.`}
          </p>
        )}

        <Link
          href={action.href}
          className={buttonVariants({
            size: "lg",
            className: urgency ? "mt-4 w-full" : "mt-[18px] w-full",
          })}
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

      {/* Each part after the state stands under its own hairline. */}
      {children && (
        <div className="mt-7 flex flex-col divide-y-[1.5px] divide-paper-line border-t-[1.5px] border-paper-line [&>*]:py-7 [&>*:last-child]:pb-0">
          {children}
        </div>
      )}
    </Panel>
  );
}
