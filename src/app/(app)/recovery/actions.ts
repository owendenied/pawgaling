"use server";

import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { formatDayAndTime, manilaDay } from "@/lib/format/dates";
import { isOwnedStoragePath } from "@/lib/media/storage";
import { writeRecap } from "@/lib/recovery/recap";
import { remindCheckIns } from "@/lib/recovery/reminders";
import { checkInScheduleSchema, checkInTimes } from "@/lib/recovery/schedule";
import { finalizeCheckIn } from "@/lib/safety/finalize";
import { FALLBACK_WATCH_FOR } from "@/lib/safety/medication-filter";
import { matchRedFlags } from "@/lib/safety/red-flags";
import { createClient } from "@/lib/supabase/server";
import type { CheckResult } from "@/lib/types/check";
import { idSchema, storagePathSchema } from "@/lib/types/common";
import { mediaKindSchema } from "@/lib/types/media";
import { checkInAnswersSchema } from "@/lib/types/recovery";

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
    await supabase
      .from("recovery_plans")
      .delete()
      .eq("owner_id", ownerId)
      .eq("id", plan.data.id);
    return {
      error: "We couldn't schedule the check-ins. Try again.",
    };
  }

  await remindCheckIns(ownerId, pet, checkIns.data);
  return { petId: pet.id };
}

const saveCheckInSchema = z.object({
  checkInId: idSchema,
  answers: checkInAnswersSchema,
  notes: z.string().trim().max(1000),
  media: z
    .array(
      z.object({
        kind: mediaKindSchema,
        path: storagePathSchema,
        durationSeconds: z.number().positive().max(120).nullable(),
      }),
    )
    .max(2)
    .refine(
      (media) => new Set(media.map((item) => item.kind)).size === media.length,
      { message: "One file of each kind" },
    ),
});
export type SaveCheckIn = z.infer<typeof saveCheckInSchema>;

export type SaveCheckInResult =
  | {
      /** Codes of the red-flag rules the answers or notes matched. */
      flags: string[];
    }
  | { error: string };

/**
 * Saves the owner's answers to an open check-in, with its new clip or
 * photo, then runs the red-flag rules on the owner's notes; a match
 * finalizes the check-in as "Go to a vet now" without the AI. (Urgent signs
 * ticked at the start of a check-in are saved as an urgent symptom check
 * instead, before any of this.) A reminder for this check-in that hasn't
 * gone out yet is removed, since the owner has already checked in.
 *
 * @param input - The check-in, the answers and the uploaded files;
 *   checked again here, since it comes from the browser.
 * @returns The red flags that matched (empty when none), or an error.
 */
export async function saveCheckIn(
  input: SaveCheckIn,
): Promise<SaveCheckInResult> {
  const ownerId = await requireOwnerId();
  const parsed = saveCheckInSchema.safeParse(input);
  const checkIn = parsed.data;
  if (
    !checkIn ||
    checkIn.media.some(
      (item) => !isOwnedStoragePath(ownerId, "checks", item.path),
    )
  ) {
    return {
      error: "Something in this check-in doesn't look right. Try again.",
    };
  }

  const supabase = await createClient();
  const open = await supabase
    .from("check_ins")
    .select("id, due_at, recovery_plans(id, pet_id, urgency)")
    .eq("owner_id", ownerId)
    .eq("id", checkIn.checkInId)
    .is("completed_at", null)
    .maybeSingle();
  const plan = open.data?.recovery_plans;
  const petId = plan?.pet_id;
  if (open.error || !plan || !petId) {
    return { error: "This check-in is already done." };
  }
  const now = new Date();
  if (open.data?.due_at && Date.parse(open.data.due_at) > now.getTime()) {
    return {
      error: `This check-in opens ${formatDayAndTime(open.data.due_at, now)}. If you notice urgent signs now, start a new symptom check instead.`,
    };
  }

  // Files first: they can only be added while the check-in is open.
  if (checkIn.media.length > 0) {
    const media = await supabase.from("check_in_media").insert(
      checkIn.media.map((item) => ({
        check_in_id: checkIn.checkInId,
        kind: item.kind,
        path: item.path,
        duration_seconds: item.durationSeconds,
      })),
    );
    if (media.error) {
      return { error: "We couldn't save the clip or photo. Try again." };
    }
  }
  const answered = await supabase
    .from("check_ins")
    .update({
      completed_at: new Date().toISOString(),
      answers: checkIn.answers,
      notes: checkIn.notes || null,
    })
    .eq("owner_id", ownerId)
    .eq("id", checkIn.checkInId)
    .is("completed_at", null)
    .select("id");
  if (answered.error || answered.data.length === 0) {
    await supabase
      .from("check_in_media")
      .delete()
      .eq("owner_id", ownerId)
      .eq("check_in_id", checkIn.checkInId);
    return {
      error:
        "We couldn't save the check-in. Check your connection and try again.",
    };
  }

  const reminder = await supabase
    .from("reminders")
    .delete()
    .eq("owner_id", ownerId)
    .eq("check_in_id", checkIn.checkInId)
    .is("sent_at", null);
  if (reminder.error) console.error(reminder.error);

  const pet = (await getPets()).find((item) => item.id === petId);
  if (!pet) throw new Error("The check-in's pet is missing");
  const rules = await getRedFlagRules();
  const matched = new Set(
    matchRedFlags(rules, {
      species: pet.species,
      answers: {},
      texts: [checkIn.notes],
    }).map((match) => match.ruleId),
  );
  if (matched.size > 0) {
    // Red flags in the notes: "Go to a vet now" without the AI, and the
    // plan goes up with it. Emergency mode doesn't wait on this save.
    try {
      await finalizeCheckIn({
        checkInId: checkIn.checkInId,
        planId: plan.id,
        ownerId,
        answer: null,
        rules,
        species: pet.species,
        answers: checkIn.answers,
        notes: checkIn.notes,
        planUrgency: plan.urgency,
      });
    } catch (error) {
      console.error(error);
    }
  }
  return {
    flags: rules
      .filter((rule) => matched.has(rule.id))
      .map((rule) => rule.code),
  };
}

export type EndPlanResult = { petId: string } | { error: string };

/**
 * Ends the pet's active plan, as recovered or stopped early. Check-ins not
 * answered yet go, with their reminders, and so do medicine reminders
 * still to come. Answered check-ins, medicines and dose logs stay for the
 * journal and the vet summary. A plan that ends in recovery gets its
 * recap written for the "Galing!" celebration.
 *
 * @param planId - The active plan.
 * @param outcome - "recovered" (all better) or "stopped".
 * @returns The pet, or an error to show.
 */
export async function endPlan(
  planId: string,
  outcome: "recovered" | "stopped",
): Promise<EndPlanResult> {
  const ownerId = await requireOwnerId();
  if (
    !idSchema.safeParse(planId).success ||
    (outcome !== "recovered" && outcome !== "stopped")
  ) {
    return { error: "Something doesn't look right. Try again." };
  }

  const supabase = await createClient();
  const ended = await supabase
    .from("recovery_plans")
    .update({ status: outcome, ended_on: manilaDay(new Date()) })
    .eq("owner_id", ownerId)
    .eq("id", planId)
    .eq("status", "active")
    .select("pet_id");
  if (ended.error || ended.data.length === 0) {
    return { error: "This plan has already ended." };
  }

  // Cleanup failures are logged: the plan has ended either way, and a
  // reminder for an ended plan finds nothing to open.
  const open = await supabase
    .from("check_ins")
    .delete()
    .eq("owner_id", ownerId)
    .eq("plan_id", planId)
    .is("completed_at", null);
  if (open.error) console.error(open.error);
  const medicines = await supabase
    .from("medications")
    .select("id")
    .eq("owner_id", ownerId)
    .eq("plan_id", planId);
  if (medicines.data?.length) {
    const doses = await supabase
      .from("reminders")
      .delete()
      .eq("owner_id", ownerId)
      .in(
        "medication_id",
        medicines.data.map((medicine) => medicine.id),
      )
      .is("sent_at", null);
    if (doses.error) console.error(doses.error);
  }
  if (outcome === "recovered") {
    await writeRecap(ownerId, ended.data[0].pet_id, planId);
  }
  return { petId: ended.data[0].pet_id };
}
