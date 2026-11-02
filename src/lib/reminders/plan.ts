import type {
  HealthRecord,
  Reminder,
  ReminderChannel,
  ReminderKind,
} from "@/lib/types/records";

/*
 * Which reminders a pet's records call for. Every next due date gets two:
 * 7 days before, so there's time to book the vet, and on the day. Both go
 * out at 9:00 AM Manila time. Only the latest record of each vaccine or
 * deworming counts, so a shot given again replaces the old due date, and
 * the latest vet visit sets the yearly wellness visit.
 */

/** How far ahead the first reminder comes. */
export const DAYS_BEFORE = 7;

/** When reminders go out, Manila time. */
const SEND_TIME = "09:00:00+08:00";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A reminder the records call for, before it's saved. */
export interface PlannedReminder {
  healthRecordId: string;
  kind: ReminderKind;
  title: string;
  /** e.g. "2027-03-07T09:00:00+08:00". */
  dueAt: string;
}

interface DueItem {
  record: HealthRecord;
  kind: ReminderKind;
  /** "YYYY-MM-DD". */
  dueOn: string;
  /** What's due, as it reads after "Bantay's", e.g. "Anti-rabies vaccine". */
  what: string;
}

function shiftDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * The same date a year later; Feb 29 becomes Feb 28.
 *
 * @param day - "YYYY-MM-DD".
 * @returns "YYYY-MM-DD".
 */
export function oneYearAfter(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year + 1, month, 0)).getUTCDate();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${year + 1}-${pad(month)}-${pad(Math.min(date, lastDay))}`;
}

// Newest first; for two on the same day, the later id wins so the choice
// never depends on the order rows come back in.
function newer(a: HealthRecord, b: HealthRecord): boolean {
  return a.givenOn !== b.givenOn ? a.givenOn > b.givenOn : a.id > b.id;
}

function vaccineWhat(name: string): string {
  return /vaccin/i.test(name) ? name : `${name} vaccine`;
}

function dewormingWhat(name: string): string {
  return name.trim().toLowerCase() === "deworming"
    ? "deworming"
    : `deworming (${name})`;
}

function dueItems(records: readonly HealthRecord[]): DueItem[] {
  const latest = new Map<string, HealthRecord>();
  for (const record of records) {
    // Names are compared loosely, so "Anti-rabies" and "anti rabies" are
    // the same shot.
    const key =
      record.kind === "vet_visit"
        ? "vet_visit"
        : `${record.kind}:${record.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    const current = latest.get(key);
    if (!current || newer(record, current)) latest.set(key, record);
  }

  const items: DueItem[] = [];
  for (const record of latest.values()) {
    if (record.kind === "vet_visit") {
      // Without a next visit from the vet, a yearly checkup is due a year on.
      items.push({
        record,
        kind: "wellness_visit",
        dueOn: record.nextDueOn ?? oneYearAfter(record.givenOn),
        what: record.nextDueOn ? "next vet visit" : "yearly wellness visit",
      });
    } else if (record.nextDueOn) {
      items.push({
        record,
        kind: record.kind,
        dueOn: record.nextDueOn,
        what:
          record.kind === "vaccine"
            ? vaccineWhat(record.name)
            : dewormingWhat(record.name),
      });
    }
  }
  return items;
}

/**
 * The reminders a pet's records call for, from now on. Reminders whose
 * time has passed are left out: a record added late doesn't send a
 * reminder for a day that's gone.
 *
 * @param petName - The pet's name, for the titles.
 * @param records - All of the pet's health records.
 * @param now - The current time.
 * @returns Two reminders per due date (fewer once their times pass).
 */
export function planReminders(
  petName: string,
  records: readonly HealthRecord[],
  now: Date,
): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  for (const item of dueItems(records)) {
    const moments = [
      {
        day: shiftDays(item.dueOn, -DAYS_BEFORE),
        when: "is due in a week",
      },
      { day: item.dueOn, when: "is due today" },
    ];
    for (const { day, when } of moments) {
      const dueAt = `${day}T${SEND_TIME}`;
      if (Date.parse(dueAt) <= now.getTime()) continue;
      planned.push({
        healthRecordId: item.record.id,
        kind: item.kind,
        title: `${petName}'s ${item.what} ${when}`.slice(0, 120),
        dueAt,
      });
    }
  }
  return planned.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

/** What has to change for the saved reminders to match the plan. */
export interface ReminderChanges {
  insert: PlannedReminder[];
  /** Unsent reminders whose title, kind or channels changed. */
  update: (PlannedReminder & { id: string })[];
  /** Ids of unsent reminders the records no longer call for. */
  remove: string[];
}

/**
 * Compares a pet's saved record reminders with the plan. A reminder is the
 * same when it's for the same record at the same moment. Sent reminders
 * are never changed or removed: they're the record of what went out.
 *
 * @param saved - The pet's saved reminders that come from records.
 * @param planned - From `planReminders`.
 * @param channels - The channels new and updated reminders should use.
 * @returns The inserts, updates and removals.
 */
export function diffReminders(
  saved: readonly Reminder[],
  planned: readonly PlannedReminder[],
  channels: readonly ReminderChannel[],
): ReminderChanges {
  const key = (recordId: string | null, dueAt: string) =>
    `${recordId}|${Date.parse(dueAt)}`;
  const left = new Map(
    saved.map((reminder) => [
      key(reminder.healthRecordId, reminder.dueAt),
      reminder,
    ]),
  );
  const changes: ReminderChanges = { insert: [], update: [], remove: [] };
  for (const plan of planned) {
    const match = left.get(key(plan.healthRecordId, plan.dueAt));
    if (!match) {
      changes.insert.push(plan);
      continue;
    }
    left.delete(key(plan.healthRecordId, plan.dueAt));
    const sameChannels =
      match.channels.length === channels.length &&
      channels.every((channel) => match.channels.includes(channel));
    if (
      match.sentAt === null &&
      (match.title !== plan.title || match.kind !== plan.kind || !sameChannels)
    ) {
      changes.update.push({ ...plan, id: match.id });
    }
  }
  for (const reminder of left.values()) {
    if (reminder.sentAt === null) changes.remove.push(reminder.id);
  }
  return changes;
}
