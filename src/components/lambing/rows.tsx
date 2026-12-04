import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * The panel's one list language: rows inside a hairline outline, split by
 * hairlines, each with a soft tile, a bold line and a muted line under
 * it. Never cards inside the panel.
 */

const TILE = {
  ube: "bg-ube-tint text-ube-ink",
  paper: "bg-paper text-ink",
  mango: "bg-mango-tint text-mango-ink",
  papaya: "bg-papaya-tint text-papaya-ink",
  green: "bg-calamansi-tint text-calamansi-ink",
} as const;

export type TileTone = keyof typeof TILE;

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ube focus-visible:outline-solid";

/** The outlined list. Its children are `<li>`s. */
export function Rows({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ul
      aria-label={label}
      className={cn(
        "divide-y-[1.5px] divide-paper-line overflow-hidden rounded-[20px] border-[1.5px] border-paper-line",
        className,
      )}
    >
      {children}
    </ul>
  );
}

/** A row's 42px tile, holding a line icon. */
export function Tile({
  tone = "paper",
  className,
  children,
}: {
  tone?: TileTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-[42px] shrink-0 items-center justify-center rounded-[13px] [&_svg]:size-5 [&_svg]:stroke-2",
        TILE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A row's two lines: bold on top, muted under it. */
export function RowText({
  title,
  detail,
  className,
}: {
  title: ReactNode;
  detail?: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("min-w-0 flex-1", className)}>
      <span className="block text-[16px] leading-[1.3] font-extrabold text-ink">
        {title}
      </span>
      {detail && (
        <span className="mt-px block text-[13.5px] leading-[1.4] font-bold text-paper-muted">
          {detail}
        </span>
      )}
    </span>
  );
}

/** The padding every row shares. */
export const ROW =
  "flex min-h-[68px] items-center gap-3.5 px-4 py-3.5 text-left";

/** A whole row that opens somewhere, with a chevron at its end. */
export function RowLink({
  href,
  tile,
  title,
  detail,
  end,
  className,
}: {
  href: string;
  tile?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  /** In place of the chevron. */
  end?: ReactNode;
  /** For the list item, such as hiding it on phones. */
  className?: string;
}) {
  return (
    <li className={className}>
      <Link
        href={href}
        className={cn(ROW, "hover:bg-paper/60 active:bg-paper", FOCUS)}
      >
        {tile}
        <RowText title={title} detail={detail} />
        {end ?? (
          <ChevronRight
            aria-hidden
            className="size-5 shrink-0 text-paper-faint"
          />
        )}
      </Link>
    </li>
  );
}

/** A row that holds its own control (a button), so it isn't a link. */
export function RowItem({
  tile,
  title,
  detail,
  end,
  as: Tag = "li",
  className,
}: {
  tile?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  end?: ReactNode;
  /** "div" for a row outside a list, as in Settings' groups. */
  as?: "li" | "div";
  className?: string;
}) {
  return (
    <Tag className={cn(ROW, className)}>
      {tile}
      <RowText title={title} detail={detail} />
      {end}
    </Tag>
  );
}

/** The outline around a group of rows that isn't a list. */
export const ROW_GROUP =
  "divide-y-[1.5px] divide-paper-line overflow-hidden rounded-[20px] border-[1.5px] border-paper-line";

/** A small tinted button at the end of a row, such as "Given". */
export const ROW_BUTTON =
  "inline-flex h-10 shrink-0 press items-center gap-1.5 rounded-xl bg-ube-tint px-3.5 font-heading text-[15px] font-semibold text-ube-ink shadow-[0_3px_0_var(--color-ube-tint-edge)] outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid disabled:opacity-60";
