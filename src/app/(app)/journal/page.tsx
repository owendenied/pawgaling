import { ChevronRight, HeartPulse, Stethoscope, Syringe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/design/empty-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import { IconTile, type Tone } from "@/components/ui/row";
import { Segmented } from "@/components/ui/segmented";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getChecks } from "@/lib/data/checks";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { getPetRecovery } from "@/lib/data/recovery";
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

function TimelineCard({ item, now }: { item: JournalItem; now: Date }) {
  const meta = KIND_META[item.kind];
  // Some entries say the same thing twice ("Deworming", "Deworming").
  const text = item.text && item.text !== item.title ? item.text : null;
  const content = (
    <div className="flex items-start gap-3.5">
      <IconTile tone={meta.tone} className="mt-0.5">
        {meta.icon}
      </IconTile>
      <div className="min-w-0 flex-1">
        <h3 className="type-option text-ink">
          <span className="sr-only">{meta.label}: </span>
          {item.title}
        </h3>
        <time
          dateTime={item.at}
          className="mt-0.5 block type-caption text-muted tabular-nums"
        >
          {formatDay(item.at, now)}
        </time>
        {item.urgency && (
          <div className="mt-2">
            <UrgencyBadge urgency={item.urgency} />
          </div>
        )}
        {text && (
          <p
            className={cn(
              "mt-2 type-body",
              item.unfinished && "font-bold text-ube-ink",
            )}
          >
            {text}
          </p>
        )}
      </div>
      {item.href && (
        <ChevronRight aria-hidden className="mt-2 size-5 shrink-0 text-muted" />
      )}
    </div>
  );

  const frame = "block rounded-2xl p-3 -mx-3 outline-hidden";

  return item.href ? (
    <Link
      href={item.href}
      className={cn(
        frame,
        "transition-[background-color,scale] duration-150 ease-out-strong hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.99] reduce-motion:transition-none",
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
  const [checks, recovery, { healthRecords }, photoUrls, language] =
    await Promise.all([
      getChecks(pet.id),
      getPetRecovery(pet.id),
      getPetRecords(pet.id),
      getPetPhotoUrls(pets),
      getLanguage(),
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

  const hrefFor = (value: JournalFilter) =>
    value === "all"
      ? `/journal?pet=${pet.id}`
      : `/journal?pet=${pet.id}&show=${value}`;

  return (
    <ScreenMood mood="petWorld">
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 lg:py-10">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-12">
          <div className="flex min-w-0 flex-col gap-5">
            <PetSwitcher
              pets={pets}
              currentId={pet.id}
              path="/journal"
              photoUrls={photoUrls}
            />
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
                        className="mb-2 type-section text-ink tabular-nums"
                      >
                        {month}
                      </h2>
                      <ol className="flex flex-col divide-y-2 divide-line">
                        {group.map((item) => (
                          <li key={item.id} className="py-1">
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
            <section
              aria-labelledby="for-the-vet"
              className="rounded-card bg-cloud p-5"
            >
              <h2 id="for-the-vet" className="type-section text-ink">
                For the vet
              </h2>
              <p className="mt-1 type-body">
                Everything here goes into {pet.name}&apos;s vet summary, ready
                to show at the clinic.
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
      </div>
    </ScreenMood>
  );
}
