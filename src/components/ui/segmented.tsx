"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useId, useState } from "react";

import { useMoodTransition } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { cn } from "@/lib/utils";

interface SegmentedProps {
  /** Names the control for screen readers. */
  label: string;
  options: readonly { value: string; label: string; href: string }[];
  value: string;
  className?: string;
}

/**
 * Two to four views in one `cloud` pill; the picked one sits on a white
 * tile that slides to the option pressed. Each option is a link that sets
 * a search parameter, so it works without JavaScript and survives a
 * reload, but the tile moves on press, before the next view has loaded.
 */
export function Segmented({
  label,
  options,
  value,
  className,
}: SegmentedProps) {
  const pill = useId();
  const slide = useMoodTransition("snappy");
  const lambing = useLambing() !== null;
  // The pressed option, until the page catches up with it.
  const [pressed, setPressed] = useState<{ to: string; from: string }>();
  const shown = pressed && pressed.from === value ? pressed.to : value;

  return (
    <nav
      aria-label={label}
      className={cn(
        "flex gap-1 rounded-2xl p-1",
        lambing ? "bg-paper" : "bg-ink/6",
        className,
      )}
    >
      {options.map((option) => {
        const current = option.value === shown;
        return (
          <Link
            key={option.value}
            href={option.href}
            scroll={false}
            aria-current={option.value === value ? "page" : undefined}
            onClick={() =>
              option.value !== value &&
              setPressed({ to: option.value, from: value })
            }
            className={cn(
              "relative flex h-10 flex-1 items-center justify-center rounded-xl px-3 text-[15px] outline-hidden transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
              lambing ? "font-heading font-semibold" : "font-bold",
              current
                ? lambing
                  ? "text-ink"
                  : "text-ube-ink"
                : "text-muted hover:text-ink",
            )}
          >
            {current && (
              <motion.span
                layoutId={pill}
                transition={slide}
                aria-hidden
                className={cn(
                  "absolute inset-0 rounded-xl bg-snow",
                  lambing
                    ? "shadow-[0_2px_6px_-2px_rgb(43_40_64/0.25)]"
                    : "shadow-card",
                )}
              />
            )}
            <span className="relative">{option.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
