import { ChevronRight, HeartPulse, Stethoscope, Syringe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/design/empty-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { STORY_THUMBS, StoryView } from "@/components/lambing/story-view";
import { choosePet } from "@/components/shell/pet-switcher";
import { SummaryIcon } from "@/components/icons/place-icons";
import { buttonVariants } from "@/components/ui/button";
import { IconTile, Row, RowGroup, type Tone } from "@/components/ui/row";
import { Segmented } from "@/components/ui/segmented";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getCheckMediaUrls, getChecks } from "@/lib/data/checks";
import { getPetRecovery } from "@/lib/data/recovery";
import { getLook } from "@/lib/design/get-look";
import { formatDay } from "@/lib/format/dates";
import { journalEntries } from "@/lib/journal";
import { cn } from "@/lib/utils";

import {
  byMonth,
  JOURNAL_FILTERS,
  journalFilter,
  journalItems,
  type JournalFilter,
  type JournalItem,
} from "./view";

export const metadata: Metadata = { title: "Health Journal" };

const EMPTY: Record<JournalFilter, string> = {
  all: "Checks, recoveries and records show up here.",
  checks: "Symptom checks show up here.",
  recovery: "Recovery plans and their check-ins show up here.",
  records: "Vaccines, deworming and vet visits show up here.",
};

const KIND_META: Record<
  JournalItem["kind"],
  { label: string; tone: Tone; icon: React.ReactNode }
> = {
  check: { label: "Check", tone: "ube", icon: <Stethoscope /> },
  recovery: { label: "Recovery", tone: "calamansi", icon: <HeartPulse /> },
  recovered: { label: "All better", tone: "calamansi", icon: <HeartPulse /> },
  "check-in": { label: "Check-in", tone: "papaya", icon: <HeartPulse /> },
  record: { label: "Record", tone: "sky", icon: <Syringe /> },
};

const tileWeekday = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  weekday: "short",
});
const tileDay = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  day: "numeric",
});

/**
 * The day an entry happened, as a small calendar tile on the timeline's
 * rail (Manila time): the weekday over the date.
 */
function DayTile({ at }: { at: string }) {
  const date = new Date(at);
  return (
    <span
      aria-hidden
      className="relative z-10 flex size-[52px] flex-col items-center justify-center rounded-2xl bg-snow shadow-card"
    >
      <span className="text-[13px] leading-none font-bold text-muted">
        {tileWeekday.format(date)}
      </span>
      <span className="mt-1 font-heading text-[22px] leading-none font-semibold text-ink tabular-nums">
        {tileDay.format(date)}
      </span>
    </span>
  );
}

function TimelineCard({ item, now }: { item: JournalItem; now: Date }) {
  const meta = KIND_META[item.kind];
  // Some entries say the same thing twice ("Deworming", "Deworming").
  const text = item.text && item.text !== item.title ? item.text : null;
  // The kind's tile, the title and the day share the top row; the badge
  // and the line run the card's full width under them, so a long urgency
  // label stays on one line on a phone.
  const content = (
    <>
      <div className="flex items-center gap-3">
        <IconTile tone={meta.tone}>{meta.icon}</IconTile>
        <div className="min-w-0 flex-1">
          <h3 className="type-option text-ink">
            <span className="sr-only">{meta.label}: </span>
            {item.title}
          </h3>
          <time
            dateTime={item.at}
            className="block type-caption text-muted tabular-nums"
          >
            {formatDay(item.at, now)}
          </time>
        </div>
        {item.href && (
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
        )}
      </div>
      {item.urgency && (
        <div className="mt-3">
          <UrgencyBadge urgency={item.urgency} />
        </div>
      )}
      {text && (
        <p
          className={cn(
            "mt-2.5 type-body",
            item.unfinished && "font-bold text-ube-ink",
          )}
        >
          {text}
        </p>
      )}
    </>
  );

  const frame = "block surface p-4 outline-hidden";

  return item.href ? (
    <Link
      href={item.href}
      className={cn(
        frame,
        "press hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
      )}
    >
      {content}
    </Link>
  ) : (
    <article className={frame}>{content}</article>
  );
}

/**
 * The Health Journal: everything that happened for a pet, newest first,
 * under plain month headings, with filters for checks, recovery and
 * records. It is the pet's story, so it uses the pet's-world mood, and it
 * shares every section's header style: no coloured band of its own. The
 * vet summary sits beside it on desktop.
 */
export default async function JournalPage({
  searchParams,
}: PageProps<"/journal">) {
  const now = new Date();
  const params = await searchParams;
  const pets = await getPets();
  const pet = choosePet(pets, params.pet);
  if (!pet) notFound();

  const filter = journalFilter(params.show);
  const [checks, recovery, { healthRecords }, language, look] =
    await Promise.all([
      getChecks(pet.id),
      getPetRecovery(pet.id),
      getPetRecords(pet.id),
      getLanguage(),
      getLook(),
    ]);

  const entries = journalEntries(
    {
      checks,
      plans: recovery.plans,
      checkIns: recovery.checkIns,
      healthRecords,
    },
    pet.id,
    language,
  );
  const items = journalItems(
    entries,
    checks.filter((check) => check.petId === pet.id),
    filter,
  );

  if (look === "lambing") {
    // A frame of the clip for the newest few entries that have one; each
    // is a signed link, so the rest of the story stays text.
    const withMedia = new Map<
      string,
      { media: (typeof checks)[number]["media"] }
    >([
      ...checks.map((check) => [check.id, check] as const),
      ...recovery.checkIns.map((checkIn) => [checkIn.id, checkIn] as const),
    ]);
    const shown = items
      .filter((item) => item.hasMedia && withMedia.has(item.id))
      .slice(0, STORY_THUMBS);
    const media = Object.fromEntries(
      await Promise.all(
        shown.map(
          async (item) =>
            [
              item.id,
              await getCheckMediaUrls(withMedia.get(item.id)!),
            ] as const,
        ),
      ),
    );
    const trends = Object.fromEntries(
      recovery.checkIns.flatMap((checkIn) =>
        checkIn.result?.ai ? [[checkIn.id, checkIn.result.ai.trend]] : [],
      ),
    );
    const nextDue = Object.fromEntries(
      healthRecords.map((record) => [record.id, record.nextDueOn]),
    );
    return (
      <StoryView
        petId={pet.id}
        petName={pet.name}
        filter={filter}
        filters={JOURNAL_FILTERS}
        groups={byMonth(items)}
        extras={{ media, trends, nextDue }}
        nowIso={now.toISOString()}
      />
    );
  }

  const hrefFor = (value: JournalFilter) =>
    value === "all"
      ? `/journal?pet=${pet.id}`
      : `/journal?pet=${pet.id}&show=${value}`;

  return (
    <ScreenMood mood="petWorld">
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 lg:py-10">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
          <div className="flex min-w-0 flex-col gap-5">
            <header>
              <h1 className="type-title text-ink">Health Journal</h1>
              <p className="mt-1 type-body">
                {entries.length === 0
                  ? `${pet.name}'s checks, recoveries and records will show up here.`
                  : `${pet.name}'s checks, recoveries and records, newest first.`}
              </p>
            </header>

            <Segmented
              label="Show"
              value={filter}
              options={JOURNAL_FILTERS.map(({ value, label }) => ({
                value,
                label,
                href: hrefFor(value),
              }))}
            />

            {items.length === 0 ? (
              <EmptyState
                className="mt-2"
                title="Nothing here yet"
                body={EMPTY[filter]}
                action={
                  filter === "all" || filter === "checks" ? (
                    <Link
                      href={`/check?pet=${pet.id}`}
                      className={buttonVariants({ variant: "secondary" })}
                    >
                      Start a check
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <div className="flex flex-col gap-8">
                {byMonth(items).map(({ month, items: group }) => {
                  const id = `month-${month.replace(/\s+/g, "-").toLowerCase()}`;
                  return (
                    <section key={month} aria-labelledby={id}>
                      <h2
                        id={id}
                        className="mb-3 px-1 type-section text-ink tabular-nums"
                      >
                        {month}
                      </h2>
                      {/* A rail down the day tiles ties the month together. */}
                      <ol className="relative flex flex-col gap-3 before:absolute before:top-4 before:bottom-4 before:left-[25px] before:w-0.5 before:rounded-full before:bg-line">
                        {group.map((item) => (
                          <li
                            key={item.id}
                            className="grid grid-cols-[52px_minmax(0,1fr)] items-start gap-3"
                          >
                            <DayTile at={item.at} />
                            <TimelineCard item={item} now={now} />
                          </li>
                        ))}
                      </ol>
                    </section>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="hidden lg:block">
            <section aria-labelledby="for-the-vet">
              <h2 id="for-the-vet" className="sr-only">
                For the vet
              </h2>
              <RowGroup>
                <Row
                  href={`/summary/${pet.id}`}
                  icon={<SummaryIcon />}
                  tone="sky"
                  label="Vet summary"
                  caption={`Everything here, ready to show at the clinic`}
                />
              </RowGroup>
            </section>
          </aside>
        </div>
      </div>
    </ScreenMood>
  );
}
