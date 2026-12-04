import {
  FileText,
  ScanLine,
  Stethoscope,
  Syringe,
  Wind,
  Worm,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { AddRecordSheet } from "@/components/records/add-record-sheet";
import { DueCalendar } from "@/components/records/due-calendar";
import { SavedBanner } from "@/components/records/saved-banner";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import {
  formatDayAndTime,
  formatDueIn,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import type { HealthRecord, RecordKind, Reminder } from "@/lib/types/records";
import { cn } from "@/lib/utils";

import { PANEL_SECTION } from "./panel";
import { RowItem, RowLink, Rows, Tile, type TileTone } from "./rows";

export type RecordsTab = "upcoming" | "calendar" | "history";

const REMINDER: Record<
  "vaccine" | "deworming" | "wellness_visit",
  { icon: LucideIcon; tone: TileTone }
> = {
  vaccine: { icon: Syringe, tone: "ube" },
  deworming: { icon: Worm, tone: "paper" },
  wellness_visit: { icon: Stethoscope, tone: "paper" },
};

const KIND: Record<
  RecordKind,
  { heading: string; icon: LucideIcon; tone: TileTone }
> = {
  vaccine: { heading: "Vaccines", icon: Syringe, tone: "ube" },
  deworming: { heading: "Deworming", icon: Worm, tone: "paper" },
  vet_visit: { heading: "Vet visits", icon: Stethoscope, tone: "paper" },
};

// Calendar days are built and read in UTC, as in the due calendar.
const monthShort = new Intl.DateTimeFormat("en-PH", {
  timeZone: "UTC",
  month: "short",
});

type RecordReminder = Reminder & { kind: keyof typeof REMINDER };

/**
 * What's due next, on paper at the top of the panel: the date set large
 * on a white tile (decoration; the text beside it has the same date).
 */
function NextDue({ reminder, now }: { reminder: Reminder; now: Date }) {
  const date = new Date(`${manilaDay(reminder.dueAt)}T00:00:00Z`);
  return (
    <section
      aria-labelledby="next-due"
      className="flex items-center gap-4 rounded-3xl bg-paper p-4"
    >
      <span
        aria-hidden
        className="flex h-[78px] w-[72px] shrink-0 flex-col items-center justify-center rounded-[18px] bg-snow leading-none shadow-[0_3px_0_var(--color-paper-line)]"
      >
        <span className="text-[12.5px] font-extrabold tracking-[0.04em] text-ube-ink uppercase">
          {monthShort.format(date)}
        </span>
        <span className="mt-0.5 font-heading text-[34px] font-semibold text-ink tabular-nums">
          {date.getUTCDate()}
        </span>
      </span>
      <div className="min-w-0">
        <h2
          id="next-due"
          className="font-heading text-[21px] leading-[1.2] font-semibold text-ink"
        >
          {reminder.title}
        </h2>
        <p className="mt-1 text-[14px] font-bold text-paper-muted tabular-nums">
          {formatDueIn(reminder.dueAt, now)} ·{" "}
          {formatDayAndTime(reminder.dueAt, now)}
        </p>
      </div>
    </section>
  );
}

function Upcoming({
  reminders,
  hadNext,
  petName,
  now,
  delivering,
}: {
  reminders: readonly RecordReminder[];
  hadNext: boolean;
  petName: string;
  now: Date;
  delivering: boolean;
}) {
  if (reminders.length === 0)
    return (
      <p className="type-body">
        {hadNext
          ? `Nothing else is due for ${petName} yet.`
          : `Nothing is due for ${petName} yet.`}{" "}
        Records with a next due date add reminders here.
      </p>
    );
  return (
    <>
      <h2 className="sr-only">After that</h2>
      <Rows>
        {reminders.map((reminder) => {
          const { icon: Icon, tone } = REMINDER[reminder.kind];
          return (
            <RowItem
              key={reminder.id}
              tile={
                <Tile tone={tone}>
                  <Icon />
                </Tile>
              }
              title={reminder.title}
              detail={`${formatDayAndTime(reminder.dueAt, now)} · ${formatDueIn(reminder.dueAt, now)}`}
              end={
                delivering ? (
                  <span className="shrink-0 text-[13px] font-bold whitespace-nowrap text-paper-muted">
                    <span className="sr-only">By </span>
                    {reminder.channels
                      .map((channel) =>
                        channel === "email" ? "Email" : "Push",
                      )
                      .join(" · ")}
                  </span>
                ) : undefined
              }
            />
          );
        })}
      </Rows>
    </>
  );
}

function History({
  records,
  petId,
}: {
  records: readonly HealthRecord[];
  petId: string;
}) {
  if (records.length === 0)
    return (
      <div>
        <p className="type-body">
          Vaccines, deworming and vet visits show up here once they&apos;re
          added.
        </p>
        <Link
          href={`/records/scan?pet=${petId}`}
          className={cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            "mt-4",
          )}
        >
          Scan a card
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      {(Object.keys(KIND) as RecordKind[]).map((kind) => {
        const list = records.filter((record) => record.kind === kind);
        if (list.length === 0) return null;
        const { heading, icon: Icon, tone } = KIND[kind];
        return (
          <section key={kind} aria-labelledby={`history-${kind}`}>
            <h2 id={`history-${kind}`} className={PANEL_SECTION}>
              {heading}
            </h2>
            <Rows className="mt-3.5">
              {list.map((record) => (
                <RowLink
                  key={record.id}
                  href={`/records/${record.id}/edit`}
                  tile={
                    <Tile tone={tone}>
                      <Icon />
                    </Tile>
                  }
                  title={record.name}
                  detail={`Given ${formatFullDate(record.givenOn)}${
                    record.nextDueOn
                      ? ` · Next due ${formatFullDate(record.nextDueOn)}`
                      : ""
                  }`}
                />
              ))}
            </Rows>
          </section>
        );
      })}
    </div>
  );
}

/**
 * Records in the new look, in the panel beside the pet: what's due next
 * on paper, then one control for coming up, the calendar and the history,
 * then the tools (scan a card, count breaths, the vet summary). "Add" in
 * the title row opens the same choice as before: scan or type it in.
 */
export function RecordsView({
  petId,
  petName,
  tab,
  reminders,
  records,
  delivering,
  done,
  nowIso,
}: {
  petId: string;
  petName: string;
  tab: RecordsTab;
  /** The records' own reminders still ahead, soonest first. */
  reminders: readonly RecordReminder[];
  /** Newest first. */
  records: readonly HealthRecord[];
  /** False while email only reaches the team, so channels aren't shown. */
  delivering: boolean;
  done: string | null;
  nowIso: string;
}) {
  const now = new Date(nowIso);
  const [next, ...later] = reminders;
  const href = (to: RecordsTab) => `/records?pet=${petId}&view=${to}`;
  const empty = records.length === 0 && reminders.length === 0;

  return (
    <Page
      mood="results"
      title="Records"
      action={<AddRecordSheet petId={petId} petName={petName} compact />}
    >
      <div className="-mt-1 flex flex-col">
        {empty ? (
          <div>
            <p className="type-body">
              No records yet. Add vaccines, deworming and vet visits from{" "}
              {petName}&apos;s card.
            </p>
            <Link
              href={`/records/scan?pet=${petId}`}
              className={cn(buttonVariants({ variant: "secondary" }), "mt-4")}
            >
              <ScanLine aria-hidden className="size-4" />
              Scan a card
            </Link>
          </div>
        ) : (
          <>
            {next && <NextDue reminder={next} now={now} />}
            <Segmented
              label="Records view"
              className={next ? "mt-5" : undefined}
              value={tab}
              options={[
                {
                  value: "upcoming",
                  label: "Coming up",
                  href: href("upcoming"),
                },
                {
                  value: "calendar",
                  label: "Calendar",
                  href: href("calendar"),
                },
                { value: "history", label: "History", href: href("history") },
              ]}
            />
            <div className={tab === "history" ? "mt-7" : "mt-4"}>
              {tab === "history" ? (
                <History records={records} petId={petId} />
              ) : tab === "calendar" ? (
                <section aria-labelledby="calendar">
                  <h2 id="calendar" className="sr-only">
                    Calendar
                  </h2>
                  <DueCalendar
                    outlined
                    today={manilaDay(now)}
                    items={reminders.map((reminder) => ({
                      day: manilaDay(reminder.dueAt),
                      label: reminder.title,
                    }))}
                  />
                </section>
              ) : (
                <Upcoming
                  reminders={later}
                  hadNext={Boolean(next)}
                  petName={petName}
                  now={now}
                  delivering={delivering}
                />
              )}
            </div>
          </>
        )}

        <section
          aria-labelledby="tools"
          className="mt-8 border-t-[1.5px] border-paper-line pt-8"
        >
          <h2 id="tools" className={PANEL_SECTION}>
            Tools
          </h2>
          <Rows className="mt-3.5">
            <RowLink
              href={`/records/scan?pet=${petId}`}
              tile={
                <Tile tone="ube">
                  <ScanLine />
                </Tile>
              }
              title="Scan a vaccine card"
              detail="Pawgaling reads the dates; you check them"
            />
            <RowLink
              href={`/records/breaths?pet=${petId}`}
              tile={
                <Tile tone="ube">
                  <Wind />
                </Tile>
              }
              title="Count breaths"
              detail={`Half a minute while ${petName} sleeps`}
            />
            <RowLink
              href={`/summary/${petId}`}
              tile={
                <Tile tone="ube">
                  <FileText />
                </Tile>
              }
              title="Vet summary"
              detail={`${petName}'s records, checks and recoveries`}
            />
          </Rows>
        </section>
      </div>
      <SavedBanner message={done} />
    </Page>
  );
}
