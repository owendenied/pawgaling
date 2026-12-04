import { Clock, Eye, Siren, type LucideIcon } from "lucide-react";

import { URGENCY_LABELS, type Urgency } from "@/lib/types/urgency";
import { cn } from "@/lib/utils";

// The icon sits on the urgency's own colour; the label stays ink on its
// tint. Gumamela is never behind small text, so go_now draws a gumamela
// rim around a white note instead of a red tint.
const STYLES: Record<Urgency, { icon: LucideIcon; note: string; dot: string }> =
  {
    go_now: {
      icon: Siren,
      note: "bg-white ring-2 ring-gumamela ring-inset",
      dot: "bg-gumamela text-white",
    },
    see_vet_soon: {
      icon: Clock,
      note: "bg-papaya-tint",
      dot: "bg-papaya text-ink",
    },
    monitor: { icon: Eye, note: "bg-mango-tint", dot: "bg-mango text-ink" },
  };

/**
 * An urgency as a short note: icon on its colour, the exact label, and
 * an optional line under it (e.g. when the next check-in is). Urgency is
 * never shown by colour alone.
 */
export function UrgencyNote({
  urgency,
  detail,
  className,
}: {
  urgency: Urgency;
  detail?: string | null;
  className?: string;
}) {
  const { icon: Icon, note, dot } = STYLES[urgency];
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-[18px] px-3 py-2.5",
        note,
        className,
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          dot,
        )}
      >
        <Icon aria-hidden className="size-5" strokeWidth={2.2} />
      </span>
      <p className="min-w-0">
        <span className="block text-[15px] leading-snug font-extrabold text-ink">
          {URGENCY_LABELS[urgency]}
        </span>
        {detail && (
          <span className="block text-[13px] font-semibold text-paper-muted">
            {detail}
          </span>
        )}
      </p>
    </div>
  );
}

/**
 * An urgency as one line in a list, such as a story entry: the icon on
 * its colour and the exact label beside it, with no box. Still icon,
 * label and colour together.
 */
export function UrgencyLine({
  urgency,
  className,
}: {
  urgency: Urgency;
  className?: string;
}) {
  const { icon: Icon, dot } = STYLES[urgency];
  return (
    <span
      className={cn(
        "flex items-start gap-2 text-[14px] leading-[22px] font-extrabold text-ink",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-full",
          dot,
        )}
      >
        <Icon aria-hidden className="size-3.5" strokeWidth={2.4} />
      </span>
      {URGENCY_LABELS[urgency]}
    </span>
  );
}
