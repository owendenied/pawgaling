import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { createMockData } from "@/lib/mock";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import {
  checkInSchema,
  doseLogSchema,
  medicationSchema,
  recoveryPlanSchema,
  type CheckIn,
  type DoseLog,
  type Medication,
  type RecoveryPlan,
} from "@/lib/types/recovery";

/** One pet's recovery: every plan, with its check-ins, medicines and doses. */
export interface PetRecovery {
  /** Oldest first; at most one is active. */
  plans: RecoveryPlan[];
  /** Scheduled and answered, in due order. */
  checkIns: CheckIn[];
  medications: Medication[];
  doseLogs: DoseLog[];
}

type CheckInRow = Tables<"check_ins"> & {
  check_in_media: Tables<"check_in_media">[];
};

/**
 * @param row - A row from `recovery_plans`.
 * @returns The plan in the shared shape.
 * @throws ZodError when the row doesn't match.
 */
export function planFromRow(row: Tables<"recovery_plans">): RecoveryPlan {
  return recoveryPlanSchema.parse({
    id: row.id,
    petId: row.pet_id,
    sourceCheckId: row.source_check_id,
    title: row.title,
    bodyRegion: row.body_region,
    status: row.status,
    urgency: row.urgency,
    watchFor: row.watch_for,
    startedOn: row.started_on,
    endedOn: row.ended_on,
    recap: row.recap,
  });
}

/**
 * @param row - A row from `check_ins` with its `check_in_media`.
 * @returns The check-in in the shared shape, its answers and result validated.
 * @throws ZodError when the row doesn't match.
 */
export function checkInFromRow(row: CheckInRow): CheckIn {
  return checkInSchema.parse({
    id: row.id,
    planId: row.plan_id,
    dueAt: row.due_at,
    completedAt: row.completed_at,
    answers: row.answers,
    notes: row.notes,
    media: row.check_in_media.map((media) => ({
      id: media.id,
      kind: media.kind,
      path: media.path,
      durationSeconds: media.duration_seconds,
    })),
    result: row.result,
  });
}

/**
 * @param row - A row from `medications`.
 * @returns The medicine in the shared shape.
 * @throws ZodError when the row doesn't match.
 */
export function medicationFromRow(row: Tables<"medications">): Medication {
  return medicationSchema.parse({
    id: row.id,
    planId: row.plan_id,
    name: row.name,
    instructions: row.instructions,
    doseTimes: row.dose_times,
    startOn: row.start_on,
    endOn: row.end_on,
  });
}

/**
 * @param row - A row from `dose_logs`.
 * @returns The log in the shared shape.
 * @throws ZodError when the row doesn't match.
 */
export function doseLogFromRow(row: Tables<"dose_logs">): DoseLog {
  return doseLogSchema.parse({
    id: row.id,
    medicationId: row.medication_id,
    scheduledFor: row.scheduled_for,
    givenAt: row.given_at,
  });
}

function demoRecovery(petId: string): PetRecovery {
  const data = createMockData();
  const plans = data.plans.filter((plan) => plan.petId === petId);
  const planIds = new Set(plans.map((plan) => plan.id));
  const medications = data.medications.filter((med) => planIds.has(med.planId));
  const medicationIds = new Set(medications.map((med) => med.id));
  return {
    plans,
    checkIns: data.checkIns.filter((checkIn) => planIds.has(checkIn.planId)),
    medications,
    doseLogs: data.doseLogs.filter((log) =>
      medicationIds.has(log.medicationId),
    ),
  };
}

/**
 * One pet's recovery, for whoever is viewing: the sample recovery in the
 * demo, the owner's own rows otherwise.
 *
 * @param petId - The pet, from `getPets`.
 * @returns Its plans, check-ins, medicines and dose logs.
 * @throws Error when the database can't be read.
 */
export async function getPetRecovery(petId: string): Promise<PetRecovery> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return demoRecovery(petId);

  const supabase = await createClient();
  const plans = await supabase
    .from("recovery_plans")
    .select("*")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .order("created_at");
  if (plans.error) {
    throw new Error(`Couldn't load recovery plans: ${plans.error.message}`);
  }
  const planIds = plans.data.map((plan) => plan.id);
  if (planIds.length === 0) {
    return { plans: [], checkIns: [], medications: [], doseLogs: [] };
  }

  const [checkIns, medications] = await Promise.all([
    supabase
      .from("check_ins")
      .select("*, check_in_media(*)")
      .eq("owner_id", viewer.userId)
      .in("plan_id", planIds)
      .order("due_at"),
    supabase
      .from("medications")
      .select("*")
      .eq("owner_id", viewer.userId)
      .in("plan_id", planIds)
      .order("created_at"),
  ]);
  if (checkIns.error) {
    throw new Error(`Couldn't load check-ins: ${checkIns.error.message}`);
  }
  if (medications.error) {
    throw new Error(`Couldn't load medicines: ${medications.error.message}`);
  }

  const medicationIds = medications.data.map((med) => med.id);
  const doseLogs =
    medicationIds.length === 0
      ? { data: [], error: null }
      : await supabase
          .from("dose_logs")
          .select("*")
          .eq("owner_id", viewer.userId)
          .in("medication_id", medicationIds)
          .order("scheduled_for");
  if (doseLogs.error) {
    throw new Error(`Couldn't load dose logs: ${doseLogs.error.message}`);
  }

  return {
    plans: plans.data.map(planFromRow),
    checkIns: checkIns.data.map(checkInFromRow),
    medications: medications.data.map(medicationFromRow),
    doseLogs: doseLogs.data.map(doseLogFromRow),
  };
}

/**
 * The pet's active plan, its latest answered check-in, and what's next.
 *
 * @param recovery - From `getPetRecovery`.
 * @returns The active plan or null, with its check-ins in due order.
 */
export function activeRecovery(recovery: PetRecovery) {
  const plan = recovery.plans.find((item) => item.status === "active") ?? null;
  const checkIns = recovery.checkIns
    .filter((checkIn) => checkIn.planId === plan?.id)
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  return {
    plan,
    checkIns,
    latestCheckIn: checkIns.findLast((c) => c.completedAt !== null) ?? null,
    nextCheckIn: checkIns.find((c) => c.completedAt === null) ?? null,
    medications: recovery.medications.filter((med) => med.planId === plan?.id),
  };
}

/**
 * One check-in with its plan, if the viewer may see it: a sample one in
 * the demo, the owner's own otherwise.
 *
 * @param id - The check-in's id.
 * @returns The check-in and its plan, or null when there's no such
 *   check-in for this viewer.
 * @throws Error when the database can't be read.
 */
export async function getCheckIn(
  id: string,
): Promise<{ checkIn: CheckIn; plan: RecoveryPlan } | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    const data = createMockData();
    const checkIn = data.checkIns.find((item) => item.id === id);
    const plan = data.plans.find((item) => item.id === checkIn?.planId);
    return checkIn && plan ? { checkIn, plan } : null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("check_ins")
    .select("*, check_in_media(*), recovery_plans(*)")
    .eq("owner_id", viewer.userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load the check-in: ${error.message}`);
  if (!data?.recovery_plans) return null;
  return {
    checkIn: checkInFromRow(data),
    plan: planFromRow(data.recovery_plans),
  };
}

/**
 * One plan by its id, if the viewer may see it: a sample plan in the
 * demo, the owner's own otherwise. For screens that are given a plan's
 * id without its pet, like the vet summary.
 *
 * @param id - The plan's id.
 * @returns The plan, or null when there's no such plan for this viewer.
 * @throws Error when the database can't be read.
 */
export async function getPlan(id: string): Promise<RecoveryPlan | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return createMockData().plans.find((plan) => plan.id === id) ?? null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recovery_plans")
    .select("*")
    .eq("owner_id", viewer.userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load the plan: ${error.message}`);
  return data && planFromRow(data);
}
