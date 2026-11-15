import Link from "next/link";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { buttonVariants } from "@/components/ui/button";
import { touches, type Language } from "@/lib/copy/touches";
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

/*
 * Home's words are the app's own. The AI's summary of a check only shows
 * on the result, where its disclaimer is; Home points there instead.
 */
function copyFor(
  status: HomeStatus,
  name: string,
  now: Date,
  language: Language,
) {
  switch (status.kind) {
    case "recovering": {
      const next = status.nextCheckIn;
      return {
        eyebrow: touches.getWell(language, name),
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
        detail: `Checked ${checkedOn(status.check.createdAt, now)}. The result says what to watch for.`,
      };
    case "calm":
      return {
        eyebrow: `How ${name} is doing`,
        headline: "Feeling good",
        detail: status.lastCheck
          ? `Last check: ${checkedOn(status.lastCheck.createdAt, now)}.`
          : "No checks yet.",
      };
  }
}

/**
 * How the pet is doing, said once: an active recovery, the latest check,
 * or a calm day, with the urgency's badge when there is one. On phones it
 * opens the sheet under the room, whose own sticky button is the main
 * action; from 768px it's the panel's first card and carries that one
 * button itself.
 */
export function StatusCard({
  status,
  action,
  name,
  now,
  language,
}: {
  status: HomeStatus;
  action: HomeAction;
  name: string;
  now: Date;
  /** With Filipino touches, or plain English. */
  language: Language;
}) {
  const { eyebrow, headline, detail } = copyFor(status, name, now, language);
  const urgency = statusUrgency(status);

  return (
    <section
      aria-labelledby="home-status"
      className="md:rounded-card md:border-2 md:border-line md:bg-snow md:p-6"
    >
      <p className="type-caption font-bold text-muted">{eyebrow}</p>
      <h2 id="home-status" className="mt-0.5 type-section text-ink">
        {headline}
      </h2>
      {urgency && (
        // Urgency the only allowed way: icon, exact label and colour.
        <div className="mt-2.5">
          <UrgencyBadge urgency={urgency} />
        </div>
      )}
      {detail && <p className="mt-2.5 type-body">{detail}</p>}
      {status.kind === "calm" && (
        <p className="mt-4 hidden type-body md:block">Something seems off?</p>
      )}
      <Link
        href={action.href}
        className={buttonVariants({
          className: "mt-4 hidden w-full md:flex",
        })}
      >
        {action.label}
      </Link>
    </section>
  );
}
