import { formatFullDate, formatFullDateAndTime } from "@/lib/format/dates";
import type { Pet } from "@/lib/types/pet";
import type {
  SummaryMedication,
  SummaryRecovery,
  SummaryWritten,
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

const TRENDS = { better: "better", same: "about the same", worse: "worse" };
const EATING = { normal: "normal", less: "less", not_eating: "not eating" };
const ENERGY = { normal: "normal", lower: "lower", very_low: "very low" };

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
    checkIn.eating && `eating ${EATING[checkIn.eating]}`,
    checkIn.energy && `energy ${ENERGY[checkIn.energy]}`,
  ].filter(Boolean);
  const trend = checkIn.trend ? TRENDS[checkIn.trend] : "checked in";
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
