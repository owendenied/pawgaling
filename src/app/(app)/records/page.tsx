import { FileText, Pill, Stethoscope, Syringe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LiveRoom, RoomPet } from "@/components/avatar/live-room";
import { EmptyState } from "@/components/design/empty-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { CalendarIcon } from "@/components/icons/place-icons";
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
import { healingProgress } from "@/lib/recovery/healing";
import { skyAt } from "@/lib/format/time-of-day";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { recentCheck } from "@/lib/types/check";
import {
  formatDayAndTime,
  formatDueIn,
  formatFullDate,
  manilaDay,
} from "@/lib/format/dates";
import type { RecordKind, Reminder } from "@/lib/types/records";
import { emailInTesting } from "@/lib/notifications/email";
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

// What a reminder is for, on its tile.
const REMINDER_ICONS: Record<Reminder["kind"], ReactNode> = {
  vaccine: <Syringe />,
  deworming: <Pill />,
  wellness_visit: <Stethoscope />,
  check_in: <CalendarIcon />,
  medication: <Pill />,
};

type View = "upcoming" | "calendar" | "history";

// What the forms and the scan say when they send the owner back here.
const DONE: Record<string, string> = { saved: "Saved!", deleted: "Deleted" };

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
  // The pet by the door mirrors how it's doing, as on Home.
  const { plan, checkIns, latestCheckIn } = activeRecovery(recovery);
  const petInput: PetStateInput = {
    pet,
    activePlan: plan,
    latestCheckIn,
    healing: healingProgress(plan, checkIns, now),
    recentCheck: plan ? null : recentCheck(checks, now),
  };
  const banner = (
    <DoorBanner key={pet.id} sky={skyAt(now)} petInput={petInput} />
  );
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
  const [next, ...later] = reminders;
  const href = (to: View) => `/records?pet=${pet.id}&view=${to}`;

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

  // Nothing recorded and nothing due: one calm prompt instead of three
  // empty views.
  if (records.length === 0 && reminders.length === 0) {
    return (
      <Page mood="results" title="Records" action={actions} wide>
        <PetSwitcher
          pets={pets}
          currentId={pet.id}
          path="/records"
          photoUrls={photoUrls}
        />
        <div className="mt-4">{banner}</div>
        <EmptyState
          className="mt-4"
          title="No records yet."
          body={`Add vaccines, deworming and vet visits from ${pet.name}'s card.`}
          action={
            <Link
              href={`/records/scan?pet=${pet.id}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              Scan a card
            </Link>
          }
        />
        <SavedBanner message={done ?? null} />
      </Page>
    );
  }

  return (
    <Page mood="results" title="Records" action={actions} wide>
      <div className="flex flex-col gap-5">
        <PetSwitcher
          pets={pets}
          currentId={pet.id}
          path="/records"
          photoUrls={photoUrls}
        />
        {banner}
        {next && <NextDueCard reminder={next} now={now} />}

        {/* Phones pick one of three views; from 1024px the upcoming list
            and the calendar fit side by side, so there are only two. */}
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
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start lg:gap-6">
            <section
              aria-labelledby="coming-up"
              className={cn(view === "calendar" && "hidden lg:block")}
            >
              {/* Not "Coming up" again: the tab above already says it,
                  and the next one is in the card. */}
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
            <section
              aria-labelledby="calendar"
              className={cn(view === "upcoming" && "hidden lg:block")}
            >
              <h2
                id="calendar"
                className="mb-3 type-section text-ink max-lg:sr-only"
              >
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
          </div>
        )}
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
  /** False while email reminders are still being set up. */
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
          // The tile says what kind of thing is due; sky is the colour
          // of every reminder.
          icon={REMINDER_ICONS[reminder.kind]}
          label={reminder.title}
          caption={`${formatDayAndTime(reminder.dueAt, now)} · ${formatDueIn(reminder.dueAt, now)}`}
          // While email is still being set up, Settings says so; the
          // rows don't claim a delivery that isn't happening.
          trailing={
            delivering ? <Channels channels={reminder.channels} /> : undefined
          }
        />
      ))}
    </RowGroup>
  );
}

/** How a reminder arrives, in words: "Email · Push". */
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

/** Past records, grouped by kind; each whole row opens its editor. */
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
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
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

/**
 * The drawer by the door: the pet sitting by the front door, ready for
 * its next walk or visit, in 3D where the browser can; otherwise just the
 * pet.
 */
function DoorBanner({
  sky,
  petInput,
}: {
  sky: ReturnType<typeof skyAt>;
  petInput: PetStateInput;
}) {
  return (
    <div className="relative flex aspect-[8/5] items-center justify-center overflow-hidden rounded-stage md:aspect-[12/5]">
      {/* The page is calm, but by the door the pet is at home: it idles,
        blinks and looks around, as in the pet's other rooms. */}
      <ScreenMood mood="petWorld" className="contents">
        <LiveRoom
          room="entryway"
          sky={sky}
          pose="pose_sit"
          moments
          {...petInput}
        >
          <RoomPet {...petInput} className="w-2/5 max-w-56" />
        </LiveRoom>
      </ScreenMood>
    </div>
  );
}
