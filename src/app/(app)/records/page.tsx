import {
  Camera,
  FileText,
  Pencil,
  Pill,
  Stethoscope,
  Syringe,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/design/empty-state";
import {
  DuoBoltIcon,
  DuoRecordsIcon,
  DuoShieldIcon,
  DuoStreakIcon,
} from "@/components/icons/duolingo-icons";
import { CalendarIcon } from "@/components/icons/place-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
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
import { getChecks } from "@/lib/data/checks";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import {
  formatAge,
  formatDayAndTime,
  formatDueIn,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import { careStreak } from "@/lib/home/streak";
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

const REMINDER_ICONS: Record<Reminder["kind"], ReactNode> = {
  vaccine: <Syringe />,
  deworming: <Pill />,
  wellness_visit: <Stethoscope />,
  check_in: <CalendarIcon />,
  medication: <Pill />,
};

type View = "upcoming" | "calendar" | "history";

const DONE: Record<string, string> = { saved: "Saved!", deleted: "Deleted" };

/**
 * Duolingo Profile & Statistics inspired Records screen:
 * - Zero 300px blank DoorBanner void
 * - Compact illustrated Pet Profile Header Card + 2x2 Statistics Grid
 * - Clean 2-column layout: Next Due + Coming up/History on the left,
 *   Vet Summary / Scan Card / Calendar rail on the right.
 */
export default async function RecordsPage({
  searchParams,
}: PageProps<"/records">) {
  const now = new Date();
  const params = await searchParams;
  const pets = await getPets();
  const pet = choosePet(pets, params.pet);
  if (!pet) redirect("/onboarding");

  const [
    { healthRecords, reminders: allReminders },
    photoUrls,
    recovery,
    checks,
  ] = await Promise.all([
    getPetRecords(pet.id),
    getPetPhotoUrls(pets),
    getPetRecovery(pet.id),
    getChecks(pet.id),
  ]);

  const { medications } = activeRecovery(recovery);
  const streak = careStreak({ medications, doseLogs: recovery.doseLogs }, now);

  const view: View =
    params.view === "calendar" || params.view === "history"
      ? params.view
      : "upcoming";
  const done = typeof params.done === "string" ? DONE[params.done] : undefined;

  const reminders = allReminders
    .filter((item) => new Date(item.dueAt) >= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const records = healthRecords.toSorted((a, b) =>
    b.givenOn.localeCompare(a.givenOn),
  );
  const vaccineCount = records.filter((item) => item.kind === "vaccine").length;
  const [next, ...later] = reminders;
  const href = (to: View) => `/records?pet=${pet.id}&view=${to}`;

  const petHeader = (
    <section
      aria-label={`${pet.name}'s profile summary`}
      className="flex flex-wrap items-center justify-between gap-4 rounded-card border-2 border-sky/40 bg-sky-tint p-5"
    >
      <div className="flex min-w-0 items-center gap-4">
        <PetPhoto
          species={pet.species}
          photoUrl={photoUrls[pet.id]}
          coat={pet.traits.coatPrimary}
          traits={{ species: pet.species, ...pet.traits }}
          size={64}
          className="border-white bg-snow"
        />
        <div className="min-w-0">
          <p className="text-xs font-extrabold tracking-[0.08em] text-sky-ink uppercase">
            Health passport
          </p>
          <h2 className="truncate font-heading text-[24px] leading-tight font-bold text-ink">
            {pet.name}
          </h2>
          <p className="truncate text-sm font-bold text-ink-soft">
            {pet.breed} · {formatAge(pet.birthDate, now)}
          </p>
        </div>
      </div>

      <Link
        href={`/settings/pets/${pet.id}/avatar`}
        aria-label={`Edit ${pet.name}'s avatar`}
        className="inline-flex size-10 items-center justify-center rounded-xl border-2 border-sky/35 bg-snow text-sky-ink outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Pencil aria-hidden className="size-4" />
      </Link>
    </section>
  );

  const statsGrid = (
    <section aria-label="Health statistics">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-3 rounded-2xl border-2 border-line bg-snow p-4">
          <DuoShieldIcon className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-heading text-xl leading-none font-bold text-ink tabular-nums">
              {vaccineCount}
            </p>
            <p className="mt-1 truncate text-xs font-bold text-muted">
              Vaccines
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border-2 border-line bg-snow p-4">
          <DuoBoltIcon className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-heading text-xl leading-none font-bold text-ink tabular-nums">
              {reminders.length}
            </p>
            <p className="mt-1 truncate text-xs font-bold text-muted">
              Upcoming due
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border-2 border-line bg-snow p-4">
          <DuoRecordsIcon className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-heading text-xl leading-none font-bold text-ink tabular-nums">
              {records.length}
            </p>
            <p className="mt-1 truncate text-xs font-bold text-muted">
              Total records
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border-2 border-line bg-snow p-4">
          <DuoStreakIcon className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-heading text-xl leading-none font-bold text-ink tabular-nums">
              {streak > 0 ? streak : checks.length}
            </p>
            <p className="mt-1 truncate text-xs font-bold text-muted">
              {streak > 0 ? "Day streak" : "Checks logged"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );

  const actions = (
    <div className="flex w-full gap-3 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
      <Link
        href={`/summary/${pet.id}`}
        className={buttonVariants({ variant: "secondary" })}
      >
        <FileText aria-hidden />
        Vet summary
      </Link>
      <AddRecordSheet petId={pet.id} petName={pet.name} />
    </div>
  );

  if (records.length === 0 && reminders.length === 0) {
    return (
      <Page mood="results" title="Records" action={actions} wide>
        <div className="flex flex-col gap-5">
          <PetSwitcher
            pets={pets}
            currentId={pet.id}
            path="/records"
            photoUrls={photoUrls}
          />
          {petHeader}
          {statsGrid}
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
          <PetSwitcher
            pets={pets}
            currentId={pet.id}
            path="/records"
            photoUrls={photoUrls}
          />
          {petHeader}
          {statsGrid}
          {next && <NextDueCard reminder={next} now={now} />}

          <Segmented
            label="Records view"
            className="lg:hidden"
            value={view}
            options={[
              { value: "upcoming", label: "Upcoming", href: href("upcoming") },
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
        </div>

        {/* RIGHT RAIL: Scan Card CTA + Due Calendar */}
        <aside
          className={cn(
            "flex flex-col gap-5",
            view !== "calendar" && "hidden lg:flex",
          )}
        >
          <section
            aria-labelledby="scan-card-heading"
            className="rounded-card border-2 border-line bg-snow p-5"
          >
            <h2 id="scan-card-heading" className="type-section text-ink">
              Scan vaccine card
            </h2>
            <p className="mt-1 text-sm font-semibold text-muted">
              Snap {pet.name}&apos;s booklet and we&apos;ll pull dates and next
              due reminders automatically.
            </p>
            <Link
              href={`/records/scan?pet=${pet.id}`}
              className={buttonVariants({
                variant: "secondary",
                className: "mt-4 w-full",
              })}
            >
              <Camera aria-hidden className="size-4" />
              Scan card photo
            </Link>
          </section>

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
  reminders: readonly Reminder[];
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
