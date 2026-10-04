import { Clock, Eye, Siren, type LucideIcon } from "lucide-react";

import { URGENCY_LABELS, type Urgency } from "@/lib/types/urgency";
import { cn } from "@/lib/utils";

// Text on the badge is small, so go_now uses ink on the gumamela tint
// (gumamela itself is never behind small text).
const STYLES: Record<Urgency, { icon: LucideIcon; className: string }> = {
  go_now: {
    icon: Siren,
    className: "border-gumamela bg-gumamela-tint",
  },
  see_vet_soon: { icon: Clock, className: "border-transparent bg-papaya" },
  monitor: { icon: Eye, className: "border-transparent bg-mango" },
};

/** An urgency level shown the only allowed way: icon, label and color together. */
export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const { icon: Icon, className } = STYLES[urgency];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-sm font-extrabold text-ink",
        className,
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {URGENCY_LABELS[urgency]}
    </span>
  );
}
