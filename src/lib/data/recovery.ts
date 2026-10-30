import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { createMockData } from "@/lib/mock";
import type {
  CheckIn,
  DoseLog,
  Medication,
  RecoveryPlan,
} from "@/lib/types/recovery";

export interface PetRecovery {
  plans: RecoveryPlan[];
  /** Every check-in of those plans, scheduled and completed. */
  checkIns: CheckIn[];
  medications: Medication[];
  doseLogs: DoseLog[];
}

/**
 * One pet's recovery plans with their check-ins, medicines and doses.
 * The demo gets the sample recovery; owners get none until the recovery
 * tables arrive with the recovery feature, which fills this in.
 *
 * @param petId - The pet, from `getPets`.
 * @returns The pet's recovery data.
 */
export async function getPetRecovery(petId: string): Promise<PetRecovery> {
  const viewer = await requireViewer();
  if (viewer.kind === "owner") {
    return { plans: [], checkIns: [], medications: [], doseLogs: [] };
  }
  const data = createMockData();
  const plans = data.plans.filter((plan) => plan.petId === petId);
  const planIds = new Set(plans.map((plan) => plan.id));
  const medications = data.medications.filter((medication) =>
    planIds.has(medication.planId),
  );
  const medicationIds = new Set(medications.map((medication) => medication.id));
  return {
    plans,
    checkIns: data.checkIns.filter((checkIn) => planIds.has(checkIn.planId)),
    medications,
    doseLogs: data.doseLogs.filter((log) =>
      medicationIds.has(log.medicationId),
    ),
  };
}
