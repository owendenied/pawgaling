"use server";

import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { remindCheckIns } from "@/lib/recovery/reminders";
import { checkInScheduleSchema, checkInTimes } from "@/lib/recovery/schedule";
import { FALLBACK_WATCH_FOR } from "@/lib/safety/medication-filter";
import { createClient } from "@/lib/supabase/server";
import type { CheckResult } from "@/lib/types/check";
import { idSchema } from "@/lib/types/common";

const startPlanSchema = z.object({
  checkId: idSchema,
  title: z.string().trim().min(1).max(80),
  schedule: checkInScheduleSchema,
});
export type StartPlan = z.infer<typeof startPlanSchema>;

export type StartPlanResult = { petId: string } | { error: string };

/**
 * What a plan watches for: the result's "See a vet if…" signs, or the
 * red-flag messages when a rule matched before the AI.
 *
 * @param result - The finalized result that starts the plan.
 * @returns 1–8 signs.
 */
function watchForOf(result: CheckResult): string[] {
  const signs =
    result.ai?.watchFor ?? result.redFlagMatches.map((match) => match.message);
  return signs.length > 0 ? signs.slice(0, 8) : [FALLBACK_WATCH_FOR];
}

/**
 * Starts a recovery plan from a finished symptom check: the plan takes
 * the result's urgency and signs to watch for, and gets its check-ins on
 * the schedule the owner chose, each with its own reminder.
 *
 * @param input - The check, the plan's title and the check-in schedule;
 *   checked again here, since it comes from the browser.
 * @returns The pet, to open its plan, or an error to show.
 */
export async function startPlan(input: StartPlan): Promise<StartPlanResult> {
  const ownerId = await requireOwnerId();
  const parsed = startPlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Something in this plan doesn't look right. Try again." };
  }
  const { checkId, title, schedule } = parsed.data;
  const check = await getCheck(checkId);
  if (!check?.result) {
    return { error: "This check doesn't have a result yet." };
  }
  const pet = (await getPets()).find((item) => item.id === check.petId);
  if (!pet) return { error: "This check's pet is missing." };

  const supabase = await createClient();
  const plan = await supabase
    .from("recovery_plans")
    .insert({
      pet_id: pet.id,
      source_check_id: check.id,
      title,
      body_region: check.bodyRegion,
      urgency: check.result.urgency,
      watch_for: watchForOf(check.result),
    })
    .select("id")
    .single();
  if (plan.error) {
    return {
      error:
        plan.error.code === "23505"
          ? `${pet.name} already has a recovery plan. Finish or stop it first.`
          : "We couldn't start the plan. Check your connection and try again.",
    };
  }

  const times = checkInTimes(
    schedule,
    check.result.ai?.followUp.checkInAfterHours ?? 24,
    new Date(),
  );
  const checkIns = await supabase
    .from("check_ins")
    .insert(times.map((dueAt) => ({ plan_id: plan.data.id, due_at: dueAt })))
    .select("id, due_at");
  if (checkIns.error) {
    // A plan without its check-ins would never ask how the pet is doing.
    await supabase.from("recovery_plans").delete().eq("id", plan.data.id);
    return {
      error: "We couldn't schedule the check-ins. Try again.",
    };
  }

  await remindCheckIns(ownerId, pet, checkIns.data);
  return { petId: pet.id };
}
