import type { JournalEntry } from "@/lib/journal";
import type { SymptomCheck } from "@/lib/types/check";

/** The Journal's filters, kept in the `show` search parameter. */
export const JOURNAL_FILTERS = [
  { value: "all", label: "All" },
  { value: "checks", label: "Checks" },
  { value: "recovery", label: "Recovery" },
  { value: "records", label: "Records" },
] as const;
export type JournalFilter = (typeof JOURNAL_FILTERS)[number]["value"];

const KINDS: Record<
  Exclude<JournalFilter, "all">,
  readonly JournalEntry["kind"][]
> = {
  checks: ["check"],
  recovery: ["recovery", "check-in", "recovered"],
  records: ["record"],
};

// Dates without a time are Manila days; read them at Manila noon.
function instant(at: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(at) ? `${at}T12:00:00+08:00` : at);
}

/**
 * Where an entry opens: a check its result, a done check-in its
 * comparison, a record its details. A recovery's start and end open
 * nothing of their own; the plan lives on the recovery screen.
 */
function hrefFor(
  entry: JournalEntry,
  checkIds: ReadonlySet<string>,
): string | null {
  switch (entry.kind) {
    case "check":
      return checkIds.has(entry.id) ? `/check/${entry.id}` : null;
    case "check-in":
      return `/recovery/check-in/${entry.id}`;
    case "record":
      return `/records/${entry.id}/edit`;
    default:
      return null;
  }
}

/** A page of the Journal: an entry and where it opens, if anywhere. */
export type JournalItem = JournalEntry & {
  /** Where it opens (see `hrefFor`); an unfinished check opens to finish. */
  href: string | null;
  /** A check saved before its result came back. */
  unfinished: boolean;
};

/** Reads `show`, falling back to everything for anything unknown. */
export function journalFilter(
  show: string | string[] | undefined,
): JournalFilter {
  return (
    JOURNAL_FILTERS.find((filter) => filter.value === show)?.value ?? "all"
  );
}

/**
 * The Journal's items for a filter: the journal's entries plus the pet's
 * unfinished checks, which the check flow's "Earlier checks" link sends
 * people here to find and finish. Newest first.
 *
 * @param entries - From `journalEntries`, newest first.
 * @param checks - The pet's checks, finished or not.
 * @param filter - Which kind of entry to show.
 * @returns The items to show, newest first.
 */
export function journalItems(
  entries: readonly JournalEntry[],
  checks: readonly SymptomCheck[],
  filter: JournalFilter,
): JournalItem[] {
  const checkIds = new Set(checks.map((check) => check.id));
  const unfinished: JournalItem[] = checks
    .filter((check) => check.result === null)
    .map((check) => ({
      id: check.id,
      kind: "check",
      at: check.createdAt,
      title: "Symptom check",
      text: "Not finished yet. Open it to try again.",
      urgency: null,
      hasMedia: check.media.length > 0,
      href: `/check/${check.id}`,
      unfinished: true,
    }));
  const items: JournalItem[] = [
    ...entries.map((entry) => ({
      ...entry,
      href: hrefFor(entry, checkIds),
      unfinished: false,
    })),
    ...unfinished,
  ];
  return items
    .filter((item) => filter === "all" || KINDS[filter].includes(item.kind))
    .sort((a, b) => instant(b.at).getTime() - instant(a.at).getTime());
}

const monthName = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "long",
  year: "numeric",
});

/**
 * Groups items under month dividers, in Manila time, keeping their order.
 *
 * @param items - Newest first.
 * @returns One group per month, e.g. "November 2026", newest first.
 */
export function byMonth<T extends { at: string }>(
  items: readonly T[],
): { month: string; items: T[] }[] {
  const groups: { month: string; items: T[] }[] = [];
  for (const item of items) {
    const month = monthName.format(instant(item.at));
    const last = groups.at(-1);
    if (last?.month === month) last.items.push(item);
    else groups.push({ month, items: [item] });
  }
  return groups;
}
