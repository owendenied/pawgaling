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

// A slight, fixed tilt for each of the three polaroids.
const TILT = ["-rotate-2", "rotate-2", "-rotate-1"];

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
 * The three newest journal entries as polaroids, on desktop, each opening
 * the scrapbook.
 */
export function ScrapbookStrip({
  entries,
  coat,
  petId,
  now,
}: {
  /** Newest first. */
  entries: readonly JournalEntry[];
  coat: string;
  petId: string;
  now: Date;
}) {
  const journal = `/journal?pet=${petId}`;
  return (
    <section
      aria-labelledby="home-scrapbook"
      className="hidden rounded-card border-2 border-line bg-snow px-6 pt-4 pb-5 md:block"
    >
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 id="home-scrapbook" className="type-eyebrow text-muted">
          From the scrapbook
        </h2>
        <Link
          href={journal}
          className="rounded-md text-sm font-extrabold text-ube underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Open the journal
        </Link>
      </div>
      {entries.length === 0 ? (
        <p className="type-body">
          Nothing in the scrapbook yet. Checks, recoveries and records show up
          here.
        </p>
      ) : (
        <ul className="flex gap-3.5">
          {entries.slice(0, 3).map((entry, index) => (
            <li key={entry.id} className="max-w-[120px] min-w-0 flex-1">
              <Link
                href={journal}
                className="block rounded-sm outline-hidden transition-transform duration-80 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97] reduce-motion:transition-none"
              >
                <figure
                  className={cn(
                    "m-0 border-2 border-line bg-snow p-1.5 pb-2 shadow-polaroid",
                    TILT[index],
                  )}
                >
                  <EntryArt kind={entry.kind} coat={coat} />
                  <figcaption className="mt-1 text-center">
                    <span className="block truncate font-heading text-[13px] text-ink-soft">
                      {entry.title}
                    </span>
                    <span className="block text-xs font-semibold text-muted">
                      {formatDay(entry.at, now)}
                    </span>
                  </figcaption>
                </figure>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
