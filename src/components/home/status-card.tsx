import Link from "next/link";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDayAndTime } from "@/lib/format/dates";
import {
  checkedOn,
  statusUrgency,
  type HomeAction,
  type HomeStatus,
} from "@/lib/home/status";
import type { Urgency } from "@/lib/types/urgency";
import { cn } from "@/lib/utils";

// When the latest check, not a recovery plan, sets the pet's mood.
const AFTER_CHECK: Record<Urgency, (name: string) => string> = {
  go_now: (name) => `${name} needs a vet now`,
  see_vet_soon: (name) => `${name} should see a vet soon`,
  monitor: (name) => `Keeping an eye on ${name}`,
};

/*
 * Home's words are the app's own. The AI's summary of a check only shows
 * on the result, where its disclaimer is; Home points there instead.
 */
function copyFor(status: HomeStatus, name: string, now: Date) {
  switch (status.kind) {
    case "recovering": {
      const next = status.nextCheckIn;
      return {
        eyebrow: `Pagaling ka, ${name}!`,
        headline: `Recovering: ${status.plan.title}`,
        // A missed check-in gets a gentle nudge, never a scolding.
        detail: next
          ? status.missed
            ? `A check-in was due ${formatDayAndTime(next.dueAt, now)}. Do it when you can.`
            : `Next check-in: ${formatDayAndTime(next.dueAt, now)}`
          : null,
      };
    }
    case "check":
      return {
        eyebrow: "Latest check",
        headline: AFTER_CHECK[status.urgency](name),
        detail: `Checked ${checkedOn(status.check.createdAt, now)}. See the result for what to watch for.`,
      };
    case "calm":
      return {
        eyebrow: `How ${name} is doing`,
        headline: "Nothing to follow up",
        detail: status.lastCheck
          ? `Last check: ${checkedOn(status.lastCheck.createdAt, now)}. If something seems off, start a check.`
          : "No checks yet. If something seems off, start one.",
      };
  }
}

/**
 * How the pet is doing, in the app's neutral voice: an active recovery,
 * the latest check, or calm, with the urgency's badge when there is one.
 * On desktop it's the panel's first card, with the main action and a
 * second one. On phones it sits on the Today sheet only when there's
 * news, and the sheet's own button is the main action.
 */
export function StatusCard({
  status,
  actions,
  name,
  now,
}: {
  status: HomeStatus;
  actions: { primary: HomeAction; secondary: HomeAction };
  name: string;
  now: Date;
}) {
  const { eyebrow, headline, detail } = copyFor(status, name, now);
  const urgency = statusUrgency(status);

  return (
    <section
      aria-labelledby="home-status"
      className={cn(
        "md:rounded-panel md:bg-paper md:p-6",
        // Calm days need no card on a phone: the room says it all.
        status.kind === "calm" && "hidden md:block",
      )}
    >
      <p className="text-xs font-extrabold tracking-[0.08em] text-muted uppercase md:text-[13px]">
        {eyebrow}
      </p>
      <h2
        id="home-status"
        className="mt-1 text-xl leading-snug md:mt-2 md:text-[28px] md:leading-tight"
      >
        {headline}
      </h2>
      {urgency && (
        // Urgency the only allowed way: icon, exact label and color.
        <div className="mt-2">
          <UrgencyBadge urgency={urgency} />
        </div>
      )}
      {detail && <p className="mt-2 text-[15px] text-muted">{detail}</p>}
      <div className="mt-[18px] hidden flex-wrap gap-2.5 md:flex">
        <Link
          href={actions.primary.href}
          className={buttonVariants({
            className: "h-[52px] flex-[1_1_200px]",
          })}
        >
          {actions.primary.label}
        </Link>
        <Link
          href={actions.secondary.href}
          className={buttonVariants({
            variant: "secondary",
            className: "h-[52px] flex-[1_1_140px]",
          })}
        >
          {actions.secondary.label}
        </Link>
      </div>
    </section>
  );
}
