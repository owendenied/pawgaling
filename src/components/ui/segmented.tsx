import Link from "next/link";

import { cn } from "@/lib/utils";

interface SegmentedProps {
  /** Names the control for screen readers. */
  label: string;
  options: readonly { value: string; label: string; href: string }[];
  value: string;
  className?: string;
}

/**
 * Two to four views in one bordered pill; the picked one is a raised
 * white tile on a 2px edge. Each option is a link that sets a search
 * parameter, so it works without JavaScript and survives a reload. Views
 * swap without sliding: people switch these often.
 */
export function Segmented({
  label,
  options,
  value,
  className,
}: SegmentedProps) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex gap-1 rounded-2xl border-2 border-line bg-cloud p-1",
        className,
      )}
    >
      {options.map((option) => {
        const current = option.value === value;
        return (
          <Link
            key={option.value}
            href={option.href}
            scroll={false}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-10 flex-1 items-center justify-center rounded-xl border-2 px-3 text-[15px] font-extrabold outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
              current
                ? "border-line bg-snow text-ube-ink shadow-[0_2px_0_var(--color-line-edge)]"
                : "border-transparent text-muted hover:text-ink",
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
