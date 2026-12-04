"use client";

import {
  CalendarDays,
  Check,
  Pill,
  Stethoscope,
  Syringe,
  Worm,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import {
  DoseMarksProvider,
  doseKey,
  useDoseMarking,
  useDoseMarks,
} from "@/components/recovery/dose-marks";
import {
  daysFrom,
  formatDay,
  formatDayAndTime,
  manilaDay,
} from "@/lib/format/dates";
import type { ReminderKind, Reminder } from "@/lib/types/records";
import type { DoseLog, Medication } from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

import { PANEL_SECTION } from "./panel";
import {
  ROW_BUTTON,
  RowItem,
  RowLink,
  Rows,
  Tile,
  type TileTone,
} from "./rows";

/** How many rows a phone shows; the rest are a tap away in Records. */
const PHONE_ROWS = 2;
/** How many reminders the list shows at most. */
const REMINDERS = 2;

const KIND: Record<ReminderKind, { icon: LucideIcon; tone: TileTone }> = {
  vaccine: { icon: Syringe, tone: "ube" },
  deworming: { icon: Worm, tone: "paper" },
  wellness_visit: { icon: Stethoscope, tone: "paper" },
  check_in: { icon: CalendarDays, tone: "paper" },
  medication: { icon: Pill, tone: "ube" },
};

const LINK =
  "shrink-0 rounded-md text-[14px] font-extrabold text-ube-ink underline decoration-ube-tint-edge decoration-2 underline-offset-4 outline-hidden hover:decoration-ube-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// "8:00 AM" from a dose slot.
const time = (slot: string, now: Date) =>
  formatDayAndTime(slot, now).split(", ").at(-1) ?? "";

// "Sat, Jan 2 · in 30 days".
function when(dueAt: string, now: Date): string {
  const day = formatDay(dueAt, now);
  const days = daysFrom(now, dueAt);
  return days > 1 ? `${day} · in ${days} days` : day;
}

/**
 * Today's list in the panel: each medicine running today with its next
 * dose and a "Given" button right on the row (the plan keeps the full
 * dose list and Undo), then the next reminders. Phones show two rows;
 * the rest are in Records.
 */
export function TodayList(props: {
  medications: readonly Medication[];
  doseLogs: readonly DoseLog[];
  reminders: readonly Reminder[];
  petId: string;
  petName: string;
  nowIso: string;
  /** True for a signed-in owner; the demo keeps marks on screen only. */
  saving: boolean;
}) {
  // One box, so the provider's live region doesn't stand as a section of
  // its own in the panel.
  return (
    <div>
      <DoseMarksProvider petId={props.petId}>
        <List {...props} />
      </DoseMarksProvider>
    </div>
  );
}

function List({
  medications,
  doseLogs,
  reminders,
  petId,
  petName,
  nowIso,
  saving,
}: Parameters<typeof TodayList>[0]) {
  const { marked } = useDoseMarks();
  const { pending, problem, change } = useDoseMarking(saving);
  const now = new Date(nowIso);
  const today = manilaDay(now);
  const running = medications.filter(
    (item) =>
      item.startOn <= today && (item.endOn === null || item.endOn >= today),
  );
  const shown = reminders.slice(0, REMINDERS);
  const records = `/records?pet=${petId}`;

  const doses = running.map((medication) => {
    const logged = new Set(
      doseLogs
        .filter((log) => log.medicationId === medication.id)
        .map((log) => Date.parse(log.scheduledFor)),
    );
    const slots = [...medication.doseTimes]
      .sort()
      .map((clock) => `${today}T${clock}:00+08:00`);
    const next = slots.find(
      (slot) =>
        !logged.has(Date.parse(slot)) &&
        !marked.includes(doseKey(medication.id, slot)),
    );
    return { medication, next, count: slots.length };
  });
  const rows = doses.length + shown.length;

  return (
    <section aria-labelledby="today-list">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="today-list" className={PANEL_SECTION}>
          {doses.length > 0 ? "Today and coming up" : "Coming up"}
        </h2>
        <Link href={records} className={LINK}>
          All records
        </Link>
      </div>
      {rows === 0 ? (
        <p className="mt-3 type-body">
          No reminders for {petName} yet. Add a record to get one.
        </p>
      ) : (
        <Rows className="mt-3.5">
          {doses.map(({ medication, next, count }, index) => (
            <RowItem
              key={medication.id}
              className={cn(index >= PHONE_ROWS && "hidden md:flex")}
              tile={
                <Tile tone="ube">
                  <Pill />
                </Tile>
              }
              title={medication.name}
              detail={
                next
                  ? `${time(next, now)} · ${
                      Date.parse(next) <= now.getTime()
                        ? "not marked yet"
                        : "later today"
                    }`
                  : count > 1
                    ? "Every dose given today"
                    : "Given today"
              }
              end={
                next ? (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => change(medication.id, next, true)}
                    className={ROW_BUTTON}
                  >
                    <Check aria-hidden className="size-4 stroke-[2.6]" />
                    {/* The name keeps the word shown, so voice control finds it. */}
                    <span className="sr-only">Mark as </span>
                    Given
                    <span className="sr-only">
                      : the {time(next, now)} dose of {medication.name}
                    </span>
                  </button>
                ) : (
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-calamansi text-ink">
                    <Check aria-hidden className="size-4 stroke-3" />
                    <span className="sr-only">Done</span>
                  </span>
                )
              }
            />
          ))}
          {shown.map((reminder, index) => {
            const { icon: Icon, tone } = KIND[reminder.kind];
            return (
              <RowLink
                key={reminder.id}
                href={
                  reminder.kind === "check_in" || reminder.kind === "medication"
                    ? `/recovery?pet=${petId}`
                    : records
                }
                className={cn(
                  doses.length + index >= PHONE_ROWS && "max-md:hidden",
                )}
                tile={
                  <Tile tone={tone}>
                    <Icon />
                  </Tile>
                }
                title={reminder.title}
                detail={when(reminder.dueAt, now)}
              />
            );
          })}
        </Rows>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-[14px] font-bold text-ink">
          {problem}
        </p>
      )}
    </section>
  );
}
