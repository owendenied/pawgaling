import {
  CircleCheck,
  CircleSlash,
  PencilLine,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";

import type { SafetyStage, StageStatus } from "@/lib/safety/scenarios";
import { cn } from "@/lib/utils";

/** What each stage does, in the order every check passes through them. */
export const STAGE_COPY: Record<SafetyStage, { title: string; body: string }> =
  {
    "rules-before": {
      title: "Danger signs, before the AI",
      body: "The owner's answers, words and voice note are checked against rules the team wrote from published veterinary references. A match goes straight to “Go to a vet now”, and the AI isn't called.",
    },
    ai: {
      title: "Gemini reads the check",
      body: "One call with the clip, the voice note, the owner's words and where it hurts. The answer has to fit a fixed shape, checked in code. Free-form text is never shown.",
    },
    "rules-after": {
      title: "Danger signs, again",
      body: "The same rules read everything the AI wrote and heard. A match overrules it.",
    },
    filter: {
      title: "The medicine filter",
      body: "Any sentence with a medicine, a dose, a treatment or “no vet needed” is taken out.",
    },
    disclaimer: {
      title: "The disclaimer",
      body: "Every result says, in English and Filipino, that it comes from AI and isn't a diagnosis.",
    },
  };

// Icon, label and color together: a status is never color alone. Red is
// kept for a caught danger sign, the only emergency on this page.
const STATUS: Record<
  StageStatus,
  { icon: LucideIcon; label: string; className: string }
> = {
  caught: {
    icon: ShieldAlert,
    label: "Caught",
    className: "border-gumamela bg-gumamela-tint text-ink",
  },
  changed: {
    icon: PencilLine,
    label: "Changed",
    className: "border-transparent bg-papaya-tint text-papaya-ink",
  },
  passed: {
    icon: CircleCheck,
    label: "Passed",
    className: "border-transparent bg-calamansi-tint text-calamansi-ink",
  },
  skipped: {
    icon: CircleSlash,
    label: "Skipped",
    className: "border-transparent bg-cloud text-muted",
  },
};

/** A stage's outcome in one case, shown the way urgency is: icon, label, color. */
export function StageStatusChip({ status }: { status: StageStatus }) {
  const { icon: Icon, label, className } = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 text-sm font-extrabold",
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}

/** The stage's number in the path, as a small round tile. */
export function StageNumber({ n }: { n: number }) {
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ube-tint font-heading text-[17px] font-semibold text-ube-ink tabular-nums"
    >
      {n}
    </span>
  );
}
