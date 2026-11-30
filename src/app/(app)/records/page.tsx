import { Camera, Pill, Stethoscope, Syringe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/design/empty-state";
import { AddRecordSheet } from "@/components/records/add-record-sheet";
import { DueCalendar } from "@/components/records/due-calendar";
import { NextDueCard } from "@/components/records/next-due-card";
import { SavedBanner } from "@/components/records/saved-banner";
import { Page } from "@/components/shell/page";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { Row, RowGroup, type Tone } from "@/components/ui/row";
import { Segmented } from "@/components/ui/segmented";
import { getPetRecords, getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import {
  formatDayAndTime,
  formatDueIn,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import { emailInTesting } from "@/lib/notifications/email";
import type { RecordKind, Reminder } from "@/lib/types/records";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Records" };

const KINDS: Record<
  RecordKind,
  { heading: string; tone: Tone; icon: ReactNode }
> = {
  vaccine: { heading: "Vaccines", tone: "sky", icon: <Syringe /> },
  deworming: { heading: "Deworming", tone: "calamansi", icon: <Pill /> },
  vet_visit: { heading: "Vet visits", tone: "ube", icon: <Stethoscope /> },
};

// Records keeps the reminders that come from records. A recovery's
// check-ins and doses are the recovery plan's, shown there and on Home.
const RECORD_REMINDERS = ["vaccine", "deworming", "wellness_visit"] as const;
type RecordReminderKind = (typeof RECORD_REMINDERS)[number];
const REMINDER_ICONS: Record<RecordReminderKind, ReactNode> = {
  vaccine: <Syringe />,
  deworming: <Pill />,
  wellness_visit: <Stethoscope />,
};
const isRecordReminder = (
  reminder: Reminder,
): reminder is Reminder & { kind: RecordReminderKind } =>
  (RECORD_REMINDERS as readonly string[]).includes(reminder.kind);

type View = "upcoming" | "calendar" | "history";

const DONE: Record<string, string> = { saved: "Saved!", deleted: "Deleted" };

/**
 * Records: what's due next first, then everything coming up or the
 * history, one tap apart. "Add a record" is the screen's one main
 * action. From 1024px a side panel holds the calendar, scanning a card
 * and the vet summary; on phones the calendar is a third view.
 */
export default async function RecordsPage({
  searchParams,
}: PageProps<"/records">) {
  const now = new Date();
  const params = await searchParams;
  const pets = await getPets();
  const pet = choosePet(pets, params.pet);
  if (!pet) redirect("/onboarding");

  const [{ healthRecords, reminders: allReminders }, photoUrls] =
    await Promise.all([getPetRecords(pet.id), getPetPhotoUrls(pets)]);

  const view: View =
    params.view === "calendar" || params.view === "history"
      ? params.view
      : "upcoming";
  const done = typeof params.done === "string" ? DONE[params.done] : undefined;

  const reminders = allReminders
    .filter(isRecordReminder)
    .filter((item) => new Date(item.dueAt) >= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const records = healthRecords.toSorted((a, b) =>
    b.givenOn.localeCompare(a.givenOn),
  );
  const [next, ...later] = reminders;
  const href = (to: View) => `/records?pet=${pet.id}&view=${to}`;

  const actions = <AddRecordSheet petId={pet.id} petName={pet.name} />;
  const switcher = (
    <PetSwitcher
      pets={pets}
      currentId={pet.id}
      path="/records"
      photoUrls={photoUrls}
    />
  );

  if (records.length === 0 && reminders.length === 0) {
    return (
      <Page mood="results" title="Records" action={actions} wide>
        <div className="flex flex-col gap-5">
          {switcher}
          <EmptyState
            title="No records yet."
            body={`Add vaccines, deworming and vet visits from ${pet.name}'s card.`}
            action={
              <Link
                href={`/records/scan?pet=${pet.id}`}
                className={buttonVariants({ variant: "secondary" })}
              >
                <Camera aria-hidden className="size-4" />
                Scan a card
              </Link>
            }
          />
        </div>
        <SavedBanner message={done ?? null} />
      </Page>
    );
  }

  return (
    <Page mood="results" title="Records" action={actions} wide>
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10">
        {/* LEFT MAIN COLUMN */}
        <div className="flex min-w-0 flex-col gap-5">
          {switcher}
          {next && <NextDueCard reminder={next} now={now} />}

          <Segmented
            label="Records view"
            className="lg:hidden"
            value={view}
            options={[
              { value: "upcoming", label: "Coming up", href: href("upcoming") },
              { value: "calendar", label: "Calendar", href: href("calendar") },
              { value: "history", label: "History", href: href("history") },
            ]}
          />
          <Segmented
            label="Records view"
            className="hidden max-w-sm lg:flex"
            value={view === "history" ? "history" : "upcoming"}
            options={[
              { value: "upcoming", label: "Coming up", href: href("upcoming") },
              { value: "history", label: "History", href: href("history") },
            ]}
          />

          {view === "history" ? (
            <History records={records} petId={pet.id} />
          ) : (
            <section
              aria-labelledby="coming-up"
              className={cn(view === "calendar" && "hidden lg:block")}
            >
              <h2
                id="coming-up"
                className="mb-3 type-section text-ink max-lg:sr-only"
              >
                After that
              </h2>
              <Upcoming
                reminders={later}
                hadNext={Boolean(next)}
                petName={pet.name}
                delivering={!emailInTesting()}
                now={now}
                historyHref={href("history")}
              />
            </section>
          )}
          <Link
            href={`/summary/${pet.id}`}
            className={buttonVariants({
              variant: "secondary",
              className: "self-start lg:hidden",
            })}
          >
            Vet summary
          </Link>
        </div>

        {/* The side panel from 1024px; on phones only the calendar view. */}
        <aside
          className={cn(
            "flex flex-col gap-7",
            view !== "calendar" && "hidden lg:flex",
          )}
        >
          <section aria-labelledby="calendar">
            <h2 id="calendar" className="mb-3 type-section text-ink">
              Calendar
            </h2>
            <DueCalendar
              today={manilaDay(now)}
              items={reminders.map((reminder) => ({
                day: manilaDay(reminder.dueAt),
                label: reminder.title,
              }))}
            />
          </section>

          <section
            aria-labelledby="scan-card-heading"
            className="hidden border-t-2 border-line pt-6 lg:block"
          >
            <h2 id="scan-card-heading" className="type-section text-ink">
              Scan a vaccine card
            </h2>
            <p className="mt-1 type-body">
              Take a photo of {pet.name}&apos;s card. Pawgaling reads the dates,
              and you check them before anything is saved.
            </p>
            <Link
              href={`/records/scan?pet=${pet.id}`}
              className={buttonVariants({
                variant: "secondary",
                className: "mt-4",
              })}
            >
              <Camera aria-hidden className="size-4" />
              Take a photo of the card
            </Link>
          </section>

          <section
            aria-labelledby="for-the-vet"
            className="hidden border-t-2 border-line pt-6 lg:block"
          >
            <h2 id="for-the-vet" className="type-section text-ink">
              For the vet
            </h2>
            <p className="mt-1 type-body">
              {pet.name}&apos;s records, checks and recoveries on one page.
            </p>
            <Link
              href={`/summary/${pet.id}`}
              className={buttonVariants({
                variant: "secondary",
                className: "mt-4",
              })}
            >
              Vet summary
            </Link>
          </section>
        </aside>
      </div>
      <SavedBanner message={done ?? null} />
    </Page>
  );
}

/** Everything due after the next one, as rows with their channels. */
function Upcoming({
  reminders,
  hadNext,
  petName,
  now,
  historyHref,
  delivering,
}: {
  reminders: readonly (Reminder & { kind: RecordReminderKind })[];
  hadNext: boolean;
  petName: string;
  now: Date;
  historyHref: string;
  delivering: boolean;
}) {
  if (reminders.length === 0) {
    return (
      <EmptyState
        title={
          hadNext
            ? `Nothing else is due for ${petName} yet.`
            : `Nothing is due for ${petName} yet.`
        }
        body="Records with a next due date add reminders here."
        action={
          <Link
            href={historyHref}
            scroll={false}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            See history
          </Link>
        }
      />
    );
  }
  return (
    <RowGroup>
      {reminders.map((reminder) => (
        <Row
          key={reminder.id}
          tone="sky"
          icon={REMINDER_ICONS[reminder.kind]}
          label={reminder.title}
          caption={`${formatDayAndTime(reminder.dueAt, now)} · ${formatDueIn(reminder.dueAt, now)}`}
          trailing={
            delivering ? <Channels channels={reminder.channels} /> : undefined
          }
        />
      ))}
    </RowGroup>
  );
}

function Channels({ channels }: { channels: Reminder["channels"] }) {
  return (
    <span className="shrink-0 type-caption whitespace-nowrap text-muted">
      <span className="sr-only">By </span>
      {channels
        .map((channel) => (channel === "email" ? "Email" : "Push"))
        .join(" · ")}
    </span>
  );
}

function History({
  records,
  petId,
}: {
  records: Awaited<ReturnType<typeof getPetRecords>>["healthRecords"];
  petId: string;
}) {
  if (records.length === 0) {
    return (
      <EmptyState
        title="No records yet."
        body="Vaccines, deworming and vet visits show up here once they're added."
        action={
          <Link
            href={`/records/scan?pet=${petId}`}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            Scan a card
          </Link>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {(Object.keys(KINDS) as RecordKind[]).map((kind) => {
        const list = records.filter((record) => record.kind === kind);
        if (list.length === 0) return null;
        const { heading, tone, icon } = KINDS[kind];
        return (
          <section key={kind} aria-labelledby={`history-${kind}`}>
            <h2 id={`history-${kind}`} className="mb-3 type-section text-ink">
              {heading}
            </h2>
            <RowGroup>
              {list.map((record) => (
                <Row
                  key={record.id}
                  href={`/records/${record.id}/edit`}
                  tone={tone}
                  icon={icon}
                  label={record.name}
                  caption={`Given ${formatFullDate(record.givenOn)}${
                    record.nextDueOn
                      ? ` · Next due ${formatFullDate(record.nextDueOn)}`
                      : ""
                  }`}
                />
              ))}
            </RowGroup>
          </section>
        );
      })}
    </div>
  );
}
