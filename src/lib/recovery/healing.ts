import { daysFrom } from "@/lib/format/dates";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";

/**
 * How far along a recovery plan is, by its own day count: 0 on the day it
 * started, 1 on the day of its last scheduled check-in. The pet's bandage
 * shrinks with it (and comes off only when the plan ends, at Galing!).
 *
 * @param plan - The active plan, or null.
 * @param checkIns - The plan's check-ins, any order.
 * @param now - The current time.
 * @returns 0 to 1; 0 without a plan or a schedule.
 */
export function healingProgress(
  plan: Pick<RecoveryPlan, "startedOn"> | null,
  checkIns: readonly Pick<CheckIn, "dueAt">[],
  now: Date,
): number {
  if (!plan || checkIns.length === 0) return 0;
  const started = new Date(`${plan.startedOn}T12:00:00+08:00`);
  const last = Math.max(...checkIns.map((item) => Date.parse(item.dueAt)));
  const total = daysFrom(started, new Date(last));
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, daysFrom(started, now) / total));
}
