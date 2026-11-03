import { formatDay } from "@/lib/format/dates";
import { recentCheck, type SymptomCheck } from "@/lib/types/check";
import {
  checkInStatus,
  type CheckIn,
  type RecoveryPlan,
} from "@/lib/types/recovery";
import type { Urgency } from "@/lib/types/urgency";

/**
 * What Home leads with for a pet:
 * - `recovering`: an active recovery plan, and its next check-in
 * - `check`: a recent symptom check with no plan yet
 * - `calm`: nothing going on; the last check, if there was one
 */
export type HomeStatus =
  | {
      kind: "recovering";
      plan: RecoveryPlan;
      nextCheckIn: CheckIn | null;
      /** The next check-in's time has passed: a gentle nudge, never a sad pet. */
      missed: boolean;
    }
  | { kind: "check"; check: SymptomCheck; urgency: Urgency }
  | { kind: "calm"; lastCheck: SymptomCheck | null };

/**
 * Works out what Home leads with, the same way the avatar does: a plan
 * first, then a recent check, then calm.
 *
 * @param input - The pet's active plan and its next check-in, and its checks.
 * @param now - The current time.
 * @returns The status.
 */
export function homeStatus(
  input: {
    plan: RecoveryPlan | null;
    nextCheckIn: CheckIn | null;
    checks: readonly SymptomCheck[];
  },
  now: Date,
): HomeStatus {
  const { plan, nextCheckIn, checks } = input;
  if (plan) {
    return {
      kind: "recovering",
      plan,
      nextCheckIn,
      missed:
        nextCheckIn !== null && checkInStatus(nextCheckIn, now) === "missed",
    };
  }
  const recent = recentCheck(checks, now);
  if (recent?.result) {
    return { kind: "check", check: recent, urgency: recent.result.urgency };
  }
  const finished = checks
    .filter((check) => check.result)
    // Compare instants: saved checks are in UTC, sample ones in +08:00.
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return { kind: "calm", lastCheck: finished[0] ?? null };
}

/** The urgency Home shows with its label, when there is one. */
export function statusUrgency(status: HomeStatus): Urgency | null {
  if (status.kind === "recovering") return status.plan.urgency;
  if (status.kind === "check") return status.urgency;
  return null;
}

/** A link Home offers, as its label and where it goes. */
export interface HomeAction {
  href: string;
  label: string;
}

/**
 * The one main action Home offers for a pet, and a second one for the
 * desktop panel. The main action follows the status: the check-in when
 * it's time, the recovery plan, a check's result, or a new check on a
 * calm day. A new check is always one tap away on the nav's Check.
 *
 * @param status - From `homeStatus`.
 * @param petId - The pet on screen.
 * @param now - The current time.
 * @returns The main and second actions.
 */
export function homeActions(
  status: HomeStatus,
  petId: string,
  now: Date,
): { primary: HomeAction; secondary: HomeAction } {
  const startCheck = { href: `/check?pet=${petId}`, label: "Start a check" };
  const plan = {
    href: `/recovery?pet=${petId}`,
    label: "Open the recovery plan",
  };
  switch (status.kind) {
    case "recovering": {
      const next = status.nextCheckIn;
      const due = next !== null && new Date(next.dueAt) <= now;
      return due
        ? {
            primary: {
              href: `/recovery/check-in?pet=${petId}`,
              label: "Do the check-in",
            },
            secondary: plan,
          }
        : { primary: plan, secondary: startCheck };
    }
    case "check":
      return {
        primary: { href: `/check/${status.check.id}`, label: "See the result" },
        secondary: startCheck,
      };
    case "calm":
      return {
        primary: startCheck,
        secondary: { href: `/records/new?pet=${petId}`, label: "Add a record" },
      };
  }
}

/**
 * When a check was made, for Home's short lines: "today", "yesterday" or
 * a short date like "Mon, Nov 2", in Manila time.
 *
 * @param createdAt - When the check was made.
 * @param now - The current time.
 * @returns The day in words.
 */
export function checkedOn(createdAt: string, now: Date): string {
  const day = formatDay(createdAt, now);
  return day === "Today" || day === "Yesterday" ? day.toLowerCase() : day;
}
