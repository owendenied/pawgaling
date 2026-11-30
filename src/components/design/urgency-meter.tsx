import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";
import { cn } from "@/lib/utils";

// Calmest first, so the meter fills from the left as urgency grows.
const SCALE: readonly Urgency[] = URGENCY_LEVELS.toReversed();

// Each level's own colour fills the meter up to it; gumamela only ever
// appears for "Go to a vet now", which is an emergency.
const FILL: Record<Urgency, string> = {
  monitor: "bg-mango",
  see_vet_soon: "bg-papaya",
  go_now: "bg-gumamela",
};

/**
 * Where a result sits between "Monitor at home" and "Go to a vet now":
 * three segments, filled up to its level in that level's colour. It is a
 * picture beside the `UrgencyBadge`, never instead of it: the badge
 * carries the icon and the exact label, so the meter is hidden from
 * screen readers and never shows urgency by colour alone.
 */
export function UrgencyMeter({
  urgency,
  className,
}: {
  urgency: Urgency;
  className?: string;
}) {
  const at = SCALE.indexOf(urgency);
  return (
    <div
      aria-hidden
      data-urgency-meter={urgency}
      className={cn("flex gap-1.5", className)}
    >
      {SCALE.map((level, index) => (
        <span
          key={level}
          className={cn(
            "h-2 flex-1 rounded-full",
            index <= at ? FILL[urgency] : "bg-line",
          )}
        />
      ))}
    </div>
  );
}
