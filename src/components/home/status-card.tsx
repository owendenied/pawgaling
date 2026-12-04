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

// When the latest check, not a recovery plan, sets the pet's mood.
const AFTER_CHECK: Record<Urgency, (name: string) => string> = {
  go_now: (name) => `${name} needs a vet now`,
  see_vet_soon: (name) => `${name} should see a vet soon`,
  monitor: (name) => `Keeping an eye on ${name}`,
};

/**
 * Home's headline and line under it for a status. Home's words are the
 * app's own: the AI's summary of a check only shows on the result, where
 * its disclaimer is, and Home points there instead.
 *
 * @param status - From `homeStatus`.
 * @param name - The pet's name.
 * @param now - The current time.
 * @returns The headline and the detail line (none on some days).
 */
export function statusCopy(status: HomeStatus, name: string, now: Date) {
  switch (status.kind) {
    case "recovering": {
      const next = status.nextCheckIn;
      return {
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
        headline: AFTER_CHECK[status.urgency](name),
        detail: `Checked ${checkedOn(status.check.createdAt, now)}. The result says what to watch for.`,
      };
    case "calm":
      return {
        headline: `All quiet for ${name}`,
        detail: status.lastCheck
          ? `Last check: ${checkedOn(status.lastCheck.createdAt, now)}.`
          : "No checks yet.",
      };
  }
}

/**
 * How the pet is doing when no recovery plan is running: the latest
 * check (with its urgency badge: icon, label and colour) or a calm day,
 * said once, with Home's one button. A running plan gets RecoveryCard
 * instead.
 */
export function StatusCard({
  status,
  action,
  name,
  now,
}: {
  status: HomeStatus;
  action: HomeAction;
  name: string;
  now: Date;
}) {
  const { headline, detail } = statusCopy(status, name, now);
  const urgency = statusUrgency(status);

  return (
    <section aria-labelledby="home-status" className="surface p-5 lg:p-6">
      {urgency && (
        <div className="mb-3">
          <UrgencyBadge urgency={urgency} />
        </div>
      )}
      <h2 id="home-status" className="type-section text-ink">
        {headline}
      </h2>
      {detail && <p className="mt-2 type-body">{detail}</p>}
      {status.kind === "calm" && (
        <p className="mt-1 type-body">
          Something seems off? A check takes a few minutes.
        </p>
      )}
      <Link
        href={action.href}
        className={buttonVariants({
          size: "lg",
          className: "mt-5 w-full sm:w-auto sm:min-w-48",
        })}
      >
        {action.label}
      </Link>
    </section>
  );
}
