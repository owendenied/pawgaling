import Link from "next/link";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The job colours an icon tile can take. */
export type Tone = "ube" | "mango" | "papaya" | "calamansi" | "sky" | "cloud";

const TILE: Record<Tone, string> = {
  ube: "bg-ube-tint text-ube-ink",
  mango: "bg-mango-tint text-mango-ink",
  papaya: "bg-papaya-tint text-papaya-ink",
  calamansi: "bg-calamansi-tint text-calamansi-ink",
  sky: "bg-sky-tint text-sky-ink",
  cloud: "bg-cloud text-ink",
};

/** A 40px rounded square in a job tint, holding a 22px icon. */
export function IconTile({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl [&_svg]:size-[22px]",
        TILE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A chevron at the end of a row that opens something. */
export function Chevron({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={cn("size-5 shrink-0 text-muted", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

interface RowProps {
  icon?: ReactNode;
  tone?: Tone;
  label: ReactNode;
  caption?: ReactNode;
  /** A control or value at the end: a switch, a button, a date. */
  trailing?: ReactNode;
  /** Makes the whole row a link to this address. */
  href?: string;
  className?: string;
}

/**
 * A settings or quest row: an icon tile in a job tint, a label, a caption
 * and an optional trailing control. Rows in a group share one white card
 * (RowGroup) with hairlines between them.
 */
export function Row({
  icon,
  tone = "cloud",
  label,
  caption,
  trailing,
  href,
  className,
}: RowProps) {
  // A row that opens something is named by its label alone, with the
  // caption as its description, so voice control and screen readers
  // hear "Vet summary", not the whole sentence under it.
  const id = useId();
  const isLink = Boolean(href);
  const body = (
    <>
      {icon && <IconTile tone={tone}>{icon}</IconTile>}
      <span className="min-w-0 flex-1">
        <span
          id={`${id}-label`}
          className="block text-[17px] leading-snug font-bold text-ink"
        >
          {label}
        </span>
        {caption && (
          <span
            id={`${id}-caption`}
            aria-hidden={isLink || undefined}
            className="mt-0.5 block text-sm font-semibold text-muted"
          >
            {caption}
          </span>
        )}
      </span>
      {trailing &&
        (isLink ? (
          <span aria-hidden className="contents">
            {trailing}
          </span>
        ) : (
          trailing
        ))}
    </>
  );
  const base = "flex min-h-16 items-center gap-3.5 px-4 py-3";
  if (href) {
    return (
      <Link
        href={href}
        aria-describedby={caption ? `${id}-caption` : undefined}
        className={cn(
          base,
          "outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ube focus-visible:outline-solid active:bg-cloud",
          className,
        )}
      >
        {body}
        <Chevron />
      </Link>
    );
  }
  return <div className={cn(base, className)}>{body}</div>;
}

/** Rows that belong together, in one white card with hairlines. */
export function RowGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("divide-y divide-line overflow-hidden surface", className)}
    >
      {children}
    </div>
  );
}
