import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { PANEL_SECTION } from "./panel";

/**
 * A section of the panel under its own hairline: its heading (with
 * anything that belongs at its end, such as a link) and its content. Put
 * them in a `divide-y` column, or give the first one no hairline.
 */
export function PanelPart({
  id,
  title,
  end,
  className,
  children,
}: {
  id: string;
  title: string;
  end?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("py-7", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className={PANEL_SECTION}>
          {title}
        </h2>
        {end}
      </div>
      {children}
    </section>
  );
}

/** A plain list with ink dots, for signs and reasons read in full. */
export function DotList({
  items,
  className,
}: {
  items: readonly string[];
  className?: string;
}) {
  return (
    <ul className={cn("mt-3 flex flex-col gap-2.5", className)}>
      {items.map((item) => (
        <li
          key={item}
          className="flex gap-3 text-[16px] leading-[1.45] text-ink-soft before:mt-[9px] before:size-[7px] before:shrink-0 before:rounded-full before:bg-ink"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
