import { DEFAULT_LANGUAGE, touches, type Language } from "@/lib/copy/touches";
import type { SymptomCheck } from "@/lib/types/check";
import type { RecordKind, HealthRecord } from "@/lib/types/records";
import type { CheckIn, RecoveryPlan } from "@/lib/types/recovery";
import type { Urgency } from "@/lib/types/urgency";

export interface JournalEntry {
  id: string;
  kind: "check" | "check-in" | "recovery" | "recovered" | "record";
  /** A date or timestamp; entries sort by it, newest first. */
  at: string;
  title: string;
  text: string;
  urgency: Urgency | null;
  /** Shown as a polaroid when there's a photo or clip. */
  hasMedia: boolean;
}

const RECORD_TITLES: Record<RecordKind, string> = {
  vaccine: "Vaccine",
  deworming: "Deworming",
  vet_visit: "Vet visit",
};

const TREND_WORDS = { better: "better", same: "the same", worse: "worse" };

/**
 * Builds a pet's Health Journal: every check, check-in, recovery and
 * record, newest first.
 *
 * @param data - The owner's data; only the pet's own entries are used.
 * @param petId - The pet whose journal it is.
 * @returns The entries, newest first.
 */
export function journalEntries(
  data: {
    checks: readonly SymptomCheck[];
    plans: readonly RecoveryPlan[];
    checkIns: readonly CheckIn[];
    healthRecords: readonly HealthRecord[];
  },
  petId: string,
  language: Language = DEFAULT_LANGUAGE,
): JournalEntry[] {
  const plans = data.plans.filter((plan) => plan.petId === petId);
  const planIds = new Set(plans.map((plan) => plan.id));

  const entries: JournalEntry[] = [
    ...data.checks
      .filter((check) => check.petId === petId && check.result)
      .map((check) => ({
        id: check.id,
        kind: "check" as const,
        at: check.createdAt,
        title: "Symptom check",
        text:
          check.result?.ai?.summary ??
          check.result?.redFlagMatches[0]?.message ??
          "",
        urgency: check.result?.urgency ?? null,
        hasMedia: check.media.length > 0,
      })),
    ...plans.map((plan) => ({
      id: plan.id,
      kind: "recovery" as const,
      at: plan.startedOn,
      title: "Recovery started",
      text: plan.title,
      urgency: null,
      hasMedia: false,
    })),
    ...plans
      .filter((plan) => plan.status === "recovered" && plan.endedOn)
      .map((plan) => ({
        id: `${plan.id}-recovered`,
        kind: "recovered" as const,
        at: plan.endedOn ?? plan.startedOn,
        title: touches.recovered(language),
        text: plan.title,
        urgency: null,
        hasMedia: false,
      })),
    ...data.checkIns
      .filter((checkIn) => planIds.has(checkIn.planId) && checkIn.completedAt)
      .map((checkIn) => ({
        id: checkIn.id,
        kind: "check-in" as const,
        at: checkIn.completedAt ?? checkIn.dueAt,
        title: checkIn.result?.ai
          ? `Check-in: ${TREND_WORDS[checkIn.result.ai.trend]}`
          : "Check-in",
        text: checkIn.result?.ai?.summary ?? "",
        urgency: checkIn.result?.urgency ?? null,
        hasMedia: checkIn.media.length > 0,
      })),
    ...data.healthRecords
      .filter((record) => record.petId === petId)
      .map((record) => ({
        id: record.id,
        kind: "record" as const,
        at: record.givenOn,
        title: RECORD_TITLES[record.kind],
        text: record.name,
        urgency: null,
        hasMedia: false,
      })),
  ];
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}
