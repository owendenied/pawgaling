import { formatFullDate, formatFullDateAndTime } from "@/lib/format/dates";
import type { Pet } from "@/lib/types/pet";
import type { RecordKind } from "@/lib/types/records";
import type {
  SummaryMedication,
  SummaryRecovery,
  SummaryWritten,
  VetSummary,
} from "@/lib/types/summary";

/*
 * The plain words a vet summary uses, shared by the page and the PDF so
 * both read the same.
 */

export const SEX_WORDS: Record<Pet["sex"], string> = {
  male: "Male",
  female: "Female",
  unknown: "Not sure",
};

export const RECOVERY_STATUS: Record<SummaryRecovery["status"], string> = {
  active: "Recovering",
  recovered: "Recovered",
  stopped: "Stopped",
};

/** A check-in's answers in plain words, lowercase so they fit a sentence. */
export const TREND_WORDS = {
  better: "better",
  same: "about the same",
  worse: "worse",
} as const;
export const EATING_WORDS = {
  normal: "normal",
  less: "less",
  not_eating: "not eating",
} as const;
export const ENERGY_WORDS = {
  normal: "normal",
  lower: "lower",
  very_low: "very low",
} as const;

/**
 * A completed check-in in a few words.
 *
 * @param checkIn - One of a recovery's check-ins.
 * @returns e.g. "better; eating normal, energy lower".
 */
export function checkInWords(
  checkIn: SummaryRecovery["checkIns"][number],
): string {
  const parts = [
    checkIn.eating && `eating ${EATING_WORDS[checkIn.eating]}`,
    checkIn.energy && `energy ${ENERGY_WORDS[checkIn.energy]}`,
  ].filter(Boolean);
  const trend = checkIn.trend ? TREND_WORDS[checkIn.trend] : "checked in";
  return parts.length > 0 ? `${trend}; ${parts.join(", ")}` : trend;
}

/**
 * A medicine and its doses in one line.
 *
 * @param medication - As the owner entered it, with dose counts.
 * @returns e.g. "<name> (<instructions>), from Oct 1, 2026: 5 of 6 doses
 *   given so far, last Oct 29, 2026, 8:05 AM", with the name and
 *   instructions exactly as the owner typed them.
 */
export function medicationLine(medication: SummaryMedication): string {
  const dates = medication.endOn
    ? `${formatFullDate(medication.startOn)} to ${formatFullDate(medication.endOn)}`
    : `from ${formatFullDate(medication.startOn)}`;
  const doses = `${medication.dosesGiven} of ${medication.dosesDue} ${
    medication.dosesDue === 1 ? "dose" : "doses"
  } given so far`;
  const last = medication.lastGivenAt
    ? `, last ${formatFullDateAndTime(medication.lastGivenAt)}`
    : "";
  return `${medication.name} (${medication.instructions}), ${dates}: ${doses}${last}`;
}

/**
 * Who wrote the summary's text, so the vet knows how far to rely on it.
 *
 * @param written - The written part.
 * @returns e.g. "Drafted with AI from these records, then checked and
 *   edited by the owner."
 */
export function writtenBy(written: SummaryWritten): string {
  if (written.model === null) return "Written by the owner.";
  return written.edited
    ? "Drafted with AI from these records, then checked and edited by the owner."
    : "Drafted with AI from these records.";
}

/** One health record's kind, as a table cell says it. */
export const RECORD_KIND_WORDS: Record<RecordKind, string> = {
  vaccine: "Vaccine",
  deworming: "Deworming",
  vet_visit: "Vet visit",
};

/**
 * The record that comes due first, for the summary's "at a glance" line.
 * An overdue record has the earliest date, so it comes first.
 *
 * @param records - The summary's records.
 * @returns The record with the earliest next due date, or null when no
 *   record has one.
 */
export function nextDueRecord(
  records: VetSummary["records"],
): (VetSummary["records"][number] & { nextDueOn: string }) | null {
  let first: (VetSummary["records"][number] & { nextDueOn: string }) | null =
    null;
  for (const record of records) {
    const { nextDueOn } = record;
    if (nextDueOn !== null && (first === null || nextDueOn < first.nextDueOn)) {
      first = { ...record, nextDueOn };
    }
  }
  return first;
}

/**
 * A recovery's most recent check-in.
 *
 * @param plan - One of the summary's recoveries.
 * @returns The check-in with the latest time, or null before the first.
 */
export function latestCheckIn(
  plan: SummaryRecovery,
): SummaryRecovery["checkIns"][number] | null {
  return plan.checkIns.reduce<SummaryRecovery["checkIns"][number] | null>(
    (latest, checkIn) =>
      latest === null || checkIn.at > latest.at ? checkIn : latest,
    null,
  );
}
