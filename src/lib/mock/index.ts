import { createMockChecks } from "./checks";
import { createMockPets } from "./pets";
import { createMockRecords } from "./records";
import { createMockRecovery } from "./recovery";

export { MOCK_IDS } from "./ids";
export { demoMediaUrl, demoPetPhotoUrl } from "./media";

/**
 * Builds the sample data for UI work, in the same shapes the real backend
 * returns. Dates are relative to `now`, so reminders stay "due in a week"
 * no matter when the app is opened.
 *
 * @param now - The reference time; defaults to the current time.
 * @returns Every mock collection, keyed like the database tables.
 */
export function createMockData(now: Date = new Date()) {
  return {
    pets: createMockPets(now),
    checks: createMockChecks(now),
    ...createMockRecovery(now),
    ...createMockRecords(now),
  };
}

export type MockData = ReturnType<typeof createMockData>;
