import { cn } from "@/lib/utils";

/**
 * A chunky cloud block in the shape of what's coming, with a light band
 * sliding across it (translateX on a pseudo-element, so no layout work).
 * With reduced motion the band is gone. Hidden from screen readers; the
 * loading state around it says what's loading.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative overflow-hidden rounded-2xl bg-cloud",
        "after:absolute after:inset-0 after:animate-shimmer after:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-white)_85%,transparent),transparent)] reduce-motion:after:hidden",
        className,
      )}
    />
  );
}
