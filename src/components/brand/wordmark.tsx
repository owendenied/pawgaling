import { cn } from "@/lib/utils";

import { PawMark } from "./paw-mark";

const TONES = {
  // Ink letters and an ube paw, on paper, wall and every light surface.
  ink: { letters: "text-ink", paw: "text-ube" },
  // White letters and a mango paw, on ube only.
  white: { letters: "text-white", paw: "text-mango" },
} as const;

/**
 * The lowercase "pawgaling" wordmark, with the w drawn as the w-paw.
 * Screen readers read it as one word, "pawgaling".
 *
 * Set its size with a font-size class (`text-[32px]`). Keep it at 18px
 * or larger; smaller places use the app icon instead.
 *
 * @param tone - "ink" on light surfaces (the default), "white" on ube.
 */
export function Wordmark({
  tone = "ink",
  className,
}: {
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const colors = TONES[tone];
  return (
    <span
      role="img"
      aria-label="pawgaling"
      className={cn(
        "inline-flex items-baseline font-heading leading-none font-semibold tracking-[-0.01em]",
        colors.letters,
        className,
      )}
    >
      <span aria-hidden>pa</span>
      {/* 0.85 of the letter size tall and 1.1 times as wide as it is
          tall, sitting on the baseline like the letters around it. */}
      <PawMark
        className={cn(
          "mx-[0.03em] h-[0.85em] w-[0.935em] shrink-0",
          colors.paw,
        )}
      />
      <span aria-hidden>galing</span>
    </span>
  );
}
