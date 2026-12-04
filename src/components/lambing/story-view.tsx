import { ArrowDown, ArrowUp, Minus, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { UrgencyLine } from "@/components/design/urgency-note";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import type { Trend } from "@/lib/ai/schemas/follow-up";
import { daysFrom, formatDay, formatTime } from "@/lib/format/dates";
import type { MediaKind } from "@/lib/types/media";
import { cn } from "@/lib/utils";

import type { JournalFilter, JournalItem } from "@/app/(app)/journal/view";

import { PANEL_TITLE } from "./panel";

const TRENDS: Record<Trend, { icon: LucideIcon; label: string; dot: string }> =
  {
    better: { icon: ArrowUp, label: "Better than before", dot: "bg-calamansi" },
    same: {
      icon: Minus,
      label: "About the same as before",
      dot: "bg-paper-deep",
    },
    worse: { icon: ArrowDown, label: "Worse than before", dot: "bg-papaya" },
  };

const weekday = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  weekday: "short",
});
const dayOfMonth = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  day: "numeric",
});

// Dates without a time are Manila days; read them at Manila noon.
const instant = (at: string) =>
  new Date(/^\d{4}-\d{2}-\d{2}$/.test(at) ? `${at}T12:00:00+08:00` : at);

const hasTime = (at: string) => !/^\d{4}-\d{2}-\d{2}$/.test(at);

const DETAIL = "block text-[13.5px] leading-[1.4] font-bold text-paper-muted";

/** How many of the newest entries with a clip or photo show a frame. */
export const STORY_THUMBS = 6;

/** What a story entry needs beyond the journal's own item. */
export interface StoryExtras {
  /** Clip or photo links for the newest entries that have them. */
  media: Record<string, Partial<Record<MediaKind, string>>>;
  /** A done check-in's trend. */
  trends: Record<string, Trend>;
  /** A record's next due day, if it has one. */
  nextDue: Record<string, string | null>;
}

function DayTile({ at }: { at: string }) {
  const date = instant(at);
  return (
    <span
      aria-hidden
      className="relative z-10 flex h-[54px] w-[52px] flex-col items-center justify-center rounded-[14px] bg-paper leading-none"
    >
      <span className="text-[11.5px] font-extrabold text-paper-muted">
        {weekday.format(date)}
      </span>
      <span className="mt-[3px] font-heading text-[21px] font-semibold text-ink tabular-nums">
        {dayOfMonth.format(date)}
      </span>
    </span>
  );
}

// "Yesterday, 6:20 PM" near today; further back the tile has the day,
// so just the time.
function when(at: string, now: Date): string {
  const days = daysFrom(now, at);
  return days >= -1
    ? `${formatDay(at, now)}, ${formatTime(at)}`
    : formatTime(at);
}

function Thumb({
  media,
  label,
}: {
  media: Partial<Record<MediaKind, string>> | undefined;
  label: string;
}) {
  if (media?.photo)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link, not an optimisable asset
      <img
        src={media.photo}
        alt={label}
        className="size-[76px] shrink-0 rounded-[14px] bg-paper object-cover"
      />
    );
  if (media?.video)
    return (
      <video
        // The #t asks the browser to show a frame without playing.
        src={`${media.video}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        aria-label={label}
        className="pointer-events-none size-[76px] shrink-0 rounded-[14px] bg-paper object-cover"
      />
    );
  return null;
}

function Entry({
  item,
  extras,
  petName,
  now,
}: {
  item: JournalItem;
  extras: StoryExtras;
  petName: string;
  now: Date;
}) {
  const trend = item.kind === "check-in" ? extras.trends[item.id] : undefined;
  const record = item.kind === "record";
  // A record's name is what people know it by; its kind goes under it.
  const title = record ? item.text || item.title : item.title;
  const nextDue = record ? extras.nextDue[item.id] : null;
  const detail = record
    ? nextDue
      ? `${item.title} · next due ${formatDay(nextDue, now)}`
      : item.title
    : hasTime(item.at)
      ? when(item.at, now)
      : item.text;
  // Checks keep their one-line summary; a check-in's notes stay on its
  // own page, next to the disclaimer.
  const text =
    item.kind === "check" && item.text && item.text !== item.title
      ? item.text
      : null;
  // A check-in shows its urgency only when it asks for a vet.
  const urgency =
    item.urgency && (item.kind === "check" || item.urgency !== "monitor")
      ? item.urgency
      : null;
  const Trend = trend ? TRENDS[trend] : null;

  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] leading-[1.3] font-extrabold text-ink">
          {title}
        </span>
        {detail &&
          (!record && hasTime(item.at) ? (
            <time dateTime={item.at} className={DETAIL}>
              {detail}
            </time>
          ) : (
            <span className={DETAIL}>{detail}</span>
          ))}
        {Trend && (
          <span className="mt-[7px] flex items-center gap-2 text-[14px] leading-[22px] font-extrabold text-ink">
            <span
              className={cn(
                "flex size-[22px] shrink-0 items-center justify-center rounded-full text-ink",
                Trend.dot,
              )}
            >
              <Trend.icon aria-hidden className="size-3.5" strokeWidth={2.6} />
            </span>
            {Trend.label}
          </span>
        )}
        {urgency && <UrgencyLine urgency={urgency} className="mt-[7px]" />}
        {item.unfinished ? (
          <span className="mt-1.5 block text-[14.5px] leading-[1.45] font-bold text-ube-ink">
            {item.text}
          </span>
        ) : (
          text && (
            <span className="mt-1.5 line-clamp-2 text-[14.5px] leading-[1.45] text-ink-soft">
              {text}
            </span>
          )
        )}
      </span>
      <Thumb
        media={extras.media[item.id]}
        label={`${petName}, ${formatDay(item.at, now)}`}
      />
    </>
  );

  return item.href ? (
    <Link
      href={item.href}
      className="group -mx-2.5 -mt-1.5 flex min-w-0 items-start gap-3 rounded-2xl px-2.5 pt-1.5 pb-2 outline-hidden hover:bg-paper/60 focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-ube focus-visible:outline-solid active:bg-paper"
    >
      {body}
    </Link>
  ) : (
    <div className="flex min-w-0 items-start gap-3">{body}</div>
  );
}

/**
 * The pet's story in the new look: everything that happened, newest
 * first, under month headings, each day as a small paper tile on a rail.
 * A check shows its urgency and one line; a check-in its trend (and its
 * urgency when it asks for a vet); a record its name and next due day.
 * The newest entries with a clip show a frame of it.
 */
export function StoryView({
  petId,
  petName,
  filter,
  filters,
  groups,
  extras,
  nowIso,
}: {
  petId: string;
  petName: string;
  filter: JournalFilter;
  filters: readonly { value: JournalFilter; label: string }[];
  groups: { month: string; items: JournalItem[] }[];
  extras: StoryExtras;
  nowIso: string;
}) {
  const now = new Date(nowIso);
  const title = `${petName}'s story`;
  const hrefFor = (value: JournalFilter) =>
    value === "all"
      ? `/journal?pet=${petId}`
      : `/journal?pet=${petId}&show=${value}`;

  return (
    <Page
      mood="petWorld"
      title={title}
      heading={
        <>
          <h1 className={PANEL_TITLE}>{title}</h1>
          <nav aria-label="Show" className="mt-4">
            <ul className="flex gap-1.5 overflow-x-auto pb-1">
              {filters.map(({ value, label }) => (
                <li key={value}>
                  <Link
                    href={hrefFor(value)}
                    aria-current={value === filter ? "page" : undefined}
                    className={cn(
                      CHIP,
                      CHIP_INTERACTIVE,
                      "press px-3.5",
                      value === filter ? CHIP_PICKED : CHIP_IDLE,
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      }
    >
      {groups.length === 0 ? (
        <div className="-mt-1">
          <p className="type-body">
            {filter === "all"
              ? `${petName}'s checks, recoveries and records show up here.`
              : filter === "checks"
                ? "Symptom checks show up here."
                : filter === "recovery"
                  ? "Recovery plans and their check-ins show up here."
                  : "Vaccines, deworming and vet visits show up here."}
          </p>
          {(filter === "all" || filter === "checks") && (
            <Link
              href={`/check?pet=${petId}`}
              className={cn(buttonVariants({ variant: "secondary" }), "mt-4")}
            >
              Start a check
            </Link>
          )}
        </div>
      ) : (
        <div className="-mt-1 flex flex-col gap-[26px]">
          {groups.map(({ month, items }) => {
            const id = `month-${month.replace(/\s+/g, "-").toLowerCase()}`;
            return (
              <section key={month} aria-labelledby={id}>
                <h2
                  id={id}
                  className="mb-3 font-heading text-[17px] font-semibold text-paper-muted"
                >
                  {month}
                </h2>
                <ol>
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="relative grid grid-cols-[52px_minmax(0,1fr)] gap-3 pb-[18px] before:absolute before:top-[56px] before:bottom-0 before:left-[25px] before:w-0.5 before:bg-paper-line last:pb-0 last:before:hidden"
                    >
                      <DayTile at={item.at} />
                      <Entry
                        item={item}
                        extras={extras}
                        petName={petName}
                        now={now}
                      />
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      )}
    </Page>
  );
}
