import {
  ChevronRight,
  FileText,
  HeartPulse,
  Stethoscope,
  Syringe,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/design/empty-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { DuoChestIcon } from "@/components/icons/duolingo-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import { IconTile, type Tone } from "@/components/ui/row";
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
  const content = (
    <div className="flex items-start gap-3.5">
      <IconTile tone={meta.tone} className="mt-0.5">
        {meta.icon}
      </IconTile>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-cloud px-2 py-0.5 text-[11px] font-extrabold tracking-[0.06em] text-muted uppercase">
            {meta.label}
          </span>
          <time
            dateTime={item.at}
            className="text-xs font-bold text-muted tabular-nums"
          >
            {formatDay(item.at, now)}
          </time>
        </div>
        <h3 className="mt-1 font-heading text-[18px] leading-snug font-bold text-ink">
          {item.title}
        </h3>
        {item.urgency && (
          <div className="mt-2">
            <UrgencyBadge urgency={item.urgency} />
          </div>
        )}
        {item.text && (
          <p
            className={cn(
              "mt-2 text-sm leading-relaxed font-semibold text-ink-soft",
              item.unfinished && "font-extrabold text-ube-ink",
            )}
          >
            {item.text}
          </p>
        )}
      </div>
      {item.href && (
        <ChevronRight aria-hidden className="mt-2 size-5 shrink-0 text-muted" />
      )}
    </div>
  );

  const frame =
    "block rounded-2xl border-2 border-line bg-snow p-4 outline-hidden transition-colors duration-150";

  return item.href ? (
    <Link
      href={item.href}
      className={cn(
        frame,
        "hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.99]",
      )}
    >
      {content}
    </Link>
  ) : (
    <article className={frame}>{content}</article>
  );
}

/**
 * Duolingo Quests-inspired Health Journal:
 * - Kills the 300px blank nook void, tilted yellow-tape polaroids, and
 *   repeated placeholder mountain drawings.
 * - Clean white canvas with a vibrant ube hero banner, crisp filter chips,
 *   level editorial timeline cards grouped by month, and a right utility rail.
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
    <ScreenMood mood="results">
      <div className="mx-auto w-full max-w-[1056px] px-4 pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))] md:px-8 md:py-10">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10">
          {/* LEFT MAIN COLUMN */}
          <div className="flex min-w-0 flex-col gap-5">
            <PetSwitcher
              pets={pets}
              currentId={pet.id}
              path="/journal"
              photoUrls={photoUrls}
            />

            {/* Vibrant Duolingo Quests-style ube hero banner */}
            <header className="flex items-center justify-between gap-4 rounded-card border-b-4 border-ube-edge bg-ube px-6 py-5 text-white">
              <div className="min-w-0">
                <p className="text-xs font-extrabold tracking-[0.08em] text-white/80 uppercase">
                  {pet.name}&apos;s timeline
                </p>
                <h1 className="mt-0.5 font-heading text-[26px] leading-tight font-bold text-white sm:text-[30px]">
                  Health Journal
                </h1>
                <p className="mt-1 text-sm font-semibold text-white/90">
                  {entries.length === 0
                    ? "Checks, recoveries and vet records appear here automatically."
                    : `${entries.length} logged moment${entries.length === 1 ? "" : "s"} between vet visits.`}
                </p>
              </div>
              <PetPhoto
                species={pet.species}
                photoUrl={photoUrls[pet.id]}
                coat={pet.traits.coatPrimary}
                traits={{ species: pet.species, ...pet.traits }}
                size={64}
                className="shrink-0 border-white/40 bg-white"
              />
            </header>

            <nav
              aria-label="Show"
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-1 md:mx-0 md:px-0"
            >
              {JOURNAL_FILTERS.map(({ value, label }) => (
                <Link
                  key={value}
                  href={hrefFor(value)}
                  scroll={false}
                  aria-current={value === filter ? "page" : undefined}
                  className={cn(
                    CHIP,
                    CHIP_INTERACTIVE,
                    value === filter ? CHIP_PICKED : CHIP_IDLE,
                  )}
                >
                  {label}
                </Link>
              ))}
            </nav>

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
              <div className="flex flex-col gap-7">
                {byMonth(items).map(({ month, items: group }) => {
                  const id = `month-${month.replace(/\s+/g, "-").toLowerCase()}`;
                  return (
                    <section key={month} aria-labelledby={id}>
                      <div className="mb-3 flex items-center gap-3">
                        <h2
                          id={id}
                          className="text-xs font-extrabold tracking-[0.08em] text-muted uppercase tabular-nums"
                        >
                          {month}
                        </h2>
                        <span aria-hidden className="h-0.5 flex-1 bg-line" />
                      </div>
                      <ol className="flex flex-col gap-3">
                        {group.map((item) => (
                          <li key={item.id}>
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

          {/* RIGHT RAIL: Quick Actions & Summary */}
          <aside className="flex flex-col gap-5">
            <section
              aria-labelledby="journal-actions"
              className="rounded-card border-2 border-line bg-snow p-5"
            >
              <div className="flex items-center gap-3">
                <DuoChestIcon
                  open={entries.length > 0}
                  className="size-10 shrink-0"
                />
                <div>
                  <h2 id="journal-actions" className="type-section text-ink">
                    Ready for the vet
                  </h2>
                  <p className="text-xs font-semibold text-muted">
                    Everything here feeds into {pet.name}&apos;s summary.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2.5">
                <Link
                  href={`/check?pet=${pet.id}`}
                  className={buttonVariants({ className: "w-full" })}
                >
                  Start a symptom check
                </Link>
                <Link
                  href={`/summary/${pet.id}`}
                  className={buttonVariants({
                    variant: "secondary",
                    className: "w-full",
                  })}
                >
                  <FileText aria-hidden className="size-4" />
                  Open vet summary
                </Link>
              </div>
            </section>

            <section
              aria-labelledby="journal-breakdown"
              className="rounded-card border-2 border-line bg-snow p-5"
            >
              <h2 id="journal-breakdown" className="type-section text-ink">
                Summary
              </h2>
              <dl className="mt-3 divide-y-2 divide-line text-sm font-bold">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted">Symptom checks</dt>
                  <dd className="text-ink tabular-nums">{checks.length}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted">Recovery plans</dt>
                  <dd className="text-ink tabular-nums">
                    {recovery.plans.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted">Health records</dt>
                  <dd className="text-ink tabular-nums">
                    {healthRecords.length}
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </ScreenMood>
  );
}
