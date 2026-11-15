import Link from "next/link";
import type { CSSProperties } from "react";

import { formatDay } from "@/lib/format/dates";
import type { JournalEntry } from "@/lib/journal";
import { cn } from "@/lib/utils";

// Each kind of entry gets its own little backdrop; the pet is drawn in
// its own coat color.
const BACKDROP: Record<JournalEntry["kind"], string> = {
  check: "fill-sky-tint",
  "check-in": "fill-mango-tint",
  recovery: "fill-ube-tint",
  recovered: "fill-photo-sky",
  record: "fill-sky-morning-3",
};

// A slight, fixed tilt for each of the three slips.
const TILT = ["-rotate-1", "rotate-1", "-rotate-[0.5deg]"];

/**
 * A polaroid's little picture for a journal entry: the pet, in its coat
 * colour, on a backdrop for the kind of entry.
 */
export function EntryArt({
  kind,
  coat,
  className,
}: {
  kind: JournalEntry["kind"];
  coat: string;
  className?: string;
}) {
  const coatStyle: CSSProperties = { fill: coat };
  return (
    <svg
      viewBox="0 0 82 70"
      aria-hidden
      focusable="false"
      className={cn("block aspect-[82/70] w-full", className)}
    >
      <rect width="82" height="70" className={BACKDROP[kind]} />
      {kind === "recovered" && (
        <circle cx="62" cy="18" r="9" className="fill-photo-sun" />
      )}
      <path
        d="M0 56 Q22 46 44 54 T82 52 V70 H0 Z"
        className="fill-leaf-light"
      />
      <circle cx="38" cy="44" r="11" style={coatStyle} />
      <ellipse cx="32" cy="47" rx="5" ry="3.8" className="fill-muzzle" />
      {(kind === "recovery" || kind === "recovered") && (
        // The ube collar with its mango tag.
        <>
          <rect
            x="30"
            y="53"
            width="18"
            height="4.5"
            rx="2.25"
            className="fill-ube"
          />
          <circle cx="39" cy="60" r="2.6" className="fill-mango" />
        </>
      )}
    </svg>
  );
}

/**
 * The three newest journal entries as paper slips, from 768px, each
 * opening the scrapbook: what happened, when, and its first line. Slips
 * carry words, not a drawn stand-in for a photo, so three entries never
 * look like the same picture three times.
 */
export function ScrapbookStrip({
  entries,
  petId,
  petName,
  now,
  className,
}: {
  /** Newest first. */
  entries: readonly JournalEntry[];
  petId: string;
  petName: string;
  now: Date;
  className?: string;
}) {
  const journal = `/journal?pet=${petId}`;
  return (
    <section
      aria-labelledby="home-scrapbook"
      className={cn("hidden md:block", className)}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="home-scrapbook" className="type-section text-ink">
          From the journal
        </h2>
        <Link
          href={journal}
          className="shrink-0 rounded-md text-sm font-extrabold text-ube underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Open the journal
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="mt-2 type-body">
          {petName}&apos;s journal is empty. Checks, recoveries and records show
          up here.
        </p>
      ) : (
        <ul className="mt-3.5 grid grid-cols-3 gap-4">
          {entries.slice(0, 3).map((entry, index) => (
            <li key={entry.id} className="min-w-0">
              <Link
                href={journal}
                className={cn(
                  "flex h-full flex-col border-2 border-line bg-snow px-3.5 pt-3 pb-3.5 shadow-polaroid outline-hidden transition-transform duration-90 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97] reduce-motion:transition-none",
                  TILT[index],
                )}
              >
                <span className="type-caption text-muted tabular-nums">
                  {formatDay(entry.at, now)}
                </span>
                <span className="mt-0.5 font-heading text-[17px] leading-snug font-semibold text-ink">
                  {entry.title}
                </span>
                {entry.text && (
                  <span className="mt-1 line-clamp-2 type-caption text-ink-soft">
                    {entry.text}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
