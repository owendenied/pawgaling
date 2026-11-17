import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LiveRoom, RoomPet } from "@/components/avatar/live-room";
import { EmptyState } from "@/components/design/empty-state";
import { ScreenMood } from "@/components/design/screen-mood";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { EntryArt } from "@/components/home/scrapbook-strip";
import { choosePet, PetSwitcher } from "@/components/shell/pet-switcher";
import { buttonVariants } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import { getLanguage } from "@/lib/copy/language";
import { getPetRecords, getPets } from "@/lib/data";
import { getPetPhotoUrls } from "@/lib/data/pet-photos";
import { getChecks } from "@/lib/data/checks";
import { activeRecovery, getPetRecovery } from "@/lib/data/recovery";
import { healingProgress } from "@/lib/recovery/healing";
import { formatDay } from "@/lib/format/dates";
import { skyAt } from "@/lib/format/time-of-day";
import { journalEntries } from "@/lib/journal";
import { recentCheck } from "@/lib/types/check";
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

// A slight, fixed tilt and a strip of tape, turn and turn about, so the
// page reads as handmade without anything moving.
const TILT = ["-rotate-1", "rotate-[0.8deg]", "rotate-[-0.6deg]", "rotate-1"];
const TAPE = ["left-6 -rotate-3", "right-8 rotate-2"];

const EMPTY: Record<JournalFilter, string> = {
  all: "Checks, recoveries and records show up here.",
  checks: "Symptom checks show up here.",
  recovery: "Recovery plans and their check-ins show up here.",
  records: "Vaccines, deworming and vet visits show up here.",
};

function Polaroid({
  item,
  index,
  coat,
  now,
}: {
  item: JournalItem;
  index: number;
  coat: string;
  now: Date;
}) {
  const body = (
    <>
      <span
        aria-hidden
        className={cn(
          "absolute -top-2.5 z-10 h-5 w-20 rounded-xs bg-mango/55",
          TAPE[index % TAPE.length],
        )}
      />
      {/* A small picture pinned on the page, only for an entry that has
          a clip or a photo; the rest are slips of words, so a page of
          entries never shows the same drawing over and over. */}
      <div className="flex items-center gap-4">
        {item.hasMedia && (
          <div
            aria-hidden
            className={cn(
              "w-[72px] shrink-0 border-2 border-line bg-snow p-1 pb-2.5",
              index % 2 ? "rotate-3" : "-rotate-3",
            )}
          >
            <EntryArt kind={item.kind} coat={coat} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="type-caption text-muted tabular-nums">
            <time dateTime={item.at}>{formatDay(item.at, now)}</time>
          </p>
          <h2 className="mt-0.5 type-section text-ink">{item.title}</h2>
        </div>
      </div>
      {/* The badge and the words take the slip's full width, so a long
          urgency label stays on one line. */}
      <div>
        {item.urgency && (
          // Urgency the only allowed way: icon, exact label and colour.
          <div className="mt-3">
            <UrgencyBadge urgency={item.urgency} />
          </div>
        )}
        {item.text && (
          <p
            className={cn(
              "mt-2 type-body",
              item.unfinished && "font-bold text-ube-ink",
            )}
          >
            {item.text}
          </p>
        )}
      </div>
    </>
  );
  const frame = cn(
    "relative flex h-full flex-col bg-snow p-4 pt-5 shadow-polaroid",
    TILT[index % TILT.length],
  );
  // A check opens its result, or the check itself to finish it; the
  // whole polaroid is the link, so its name carries the whole entry.
  return item.href ? (
    <Link
      href={item.href}
      className={cn(
        frame,
        "outline-hidden transition-transform duration-90 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid active:translate-y-0.5 reduce-motion:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5",
      )}
    >
      {body}
    </Link>
  ) : (
    <article className={frame}>{body}</article>
  );
}

/**
 * The Health Journal: the one screen that keeps the warm wall and its
 * handmade touches, so it reads as a scrapbook rather than a list. Every
 * check, recovery and record is a tilted, taped polaroid, under month
 * dividers. Chips filter it (All, Checks, Recovery, Records) through the
 * `show` search parameter, so "Earlier checks" in the check flow can link
 * straight to `/journal?show=checks`, where unfinished checks wait to be
 * finished. Text on the wall is ink or ube-ink.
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
  const coat = pet.traits.coatPrimary;
  // The pet in the nook mirrors how it's doing, as on Home.
  const { plan, checkIns, latestCheckIn } = activeRecovery(recovery);
  const petInput = {
    pet,
    activePlan: plan,
    latestCheckIn,
    healing: healingProgress(plan, checkIns, now),
    recentCheck: plan ? null : recentCheck(checks, now),
  };
  const hrefFor = (value: JournalFilter) =>
    value === "all"
      ? `/journal?pet=${pet.id}`
      : `/journal?pet=${pet.id}&show=${value}`;
  let index = 0;

  return (
    <ScreenMood mood="petWorld" className="bg-wall">
      <div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:py-10">
        <h1 className="type-title text-ink">Health Journal</h1>
        {/* The scrapbook nook: the pet resting among its memories, in 3D
          where the browser can; otherwise just the pet. */}
        <div className="relative mt-4 flex aspect-[8/5] items-center justify-center overflow-hidden rounded-stage md:aspect-[12/5]">
          <LiveRoom
            key={pet.id}
            room="scrapbook-nook"
            sky={skyAt(now)}
            pose="pose_lie"
            moments
            {...petInput}
          >
            <RoomPet {...petInput} className="w-2/5 max-w-56" />
          </LiveRoom>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <PetSwitcher
            pets={pets}
            currentId={pet.id}
            path="/journal"
            photoUrls={photoUrls}
          />
          <nav
            aria-label="Show"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-2 md:mx-0 md:px-0"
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
        </div>

        {items.length === 0 ? (
          <EmptyState
            className="mt-6 border-solid"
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
          byMonth(items).map(({ month, items: group }) => {
            const id = `month-${month.replace(/\s+/g, "-").toLowerCase()}`;
            return (
              <section key={month} aria-labelledby={id} className="mt-8">
                {/* A divider, not a heading: the entries' titles are the
                    page's headings, and the month labels their list. */}
                <div className="flex items-center gap-3">
                  <span aria-hidden className="h-0.5 flex-1 bg-ube-ink/15" />
                  <p
                    id={id}
                    className="font-heading text-[17px] font-semibold text-ube-ink tabular-nums"
                  >
                    {month}
                  </p>
                  <span aria-hidden className="h-0.5 flex-1 bg-ube-ink/15" />
                </div>
                <ol className="mt-6 grid gap-7 md:grid-cols-2 md:gap-x-6 md:gap-y-8">
                  {group.map((item) => (
                    <li key={item.id}>
                      <Polaroid
                        item={item}
                        index={index++}
                        coat={coat}
                        now={now}
                      />
                    </li>
                  ))}
                </ol>
              </section>
            );
          })
        )}
      </div>
    </ScreenMood>
  );
}
