import Link from "next/link";

import { CalendarIcon } from "@/components/icons/place-icons";
import { Chevron, IconTile } from "@/components/ui/row";
import { Progress } from "@/components/ui/progress";
import type { Quest } from "@/lib/home/today";
import { cn } from "@/lib/utils";

// A small pill bottle, in the line icons' style.
function MedicineIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="6" y="3" width="12" height="4" rx="1.5" />
      <path d="M7 7h10v11a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3Z" />
      <path d="M10 13h4M12 11v4" />
    </svg>
  );
}

/**
 * One of today's quests, like Duolingo's daily quests: an icon tile, the
 * label, a small bar ("1 of 2") and, once it's complete, a calamansi tick
 * in place of the chevron, so done never rests on colour alone. The whole
 * row opens where the quest is done.
 */
export function QuestRow({ quest }: { quest: Quest }) {
  const complete = quest.done >= quest.total;
  const count =
    quest.kind === "dose"
      ? `${quest.done} of ${quest.total} given`
      : complete
        ? "Done"
        : "Not yet";
  return (
    <Link
      href={quest.href}
      className="flex min-h-16 items-center gap-3.5 rounded-2xl px-2 py-2.5 outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:bg-cloud"
    >
      <IconTile tone={quest.kind === "dose" ? "papaya" : "sky"}>
        {quest.kind === "dose" ? <MedicineIcon /> : <CalendarIcon />}
      </IconTile>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate type-option text-ink">{quest.label}</span>
          <span className="shrink-0 type-caption text-muted tabular-nums">
            {count}
          </span>
        </span>
        <Progress
          size="sm"
          tone={complete ? "calamansi" : "mango"}
          value={quest.done}
          max={quest.total}
          label={quest.label}
          valueText={`${quest.label}, ${quest.done} of ${quest.total}`}
          className="mt-1.5"
        />
        {quest.note && (
          <span className="mt-1 block type-caption text-muted">
            {quest.note}
          </span>
        )}
      </span>
      {complete ? (
        <span
          className={cn(
            "flex size-7 shrink-0 animate-pop-in items-center justify-center rounded-full bg-calamansi text-ink reduce-motion:animate-fade-in",
          )}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            <path d="m5 12 5 5 9-10" />
          </svg>
          <span className="sr-only">Complete</span>
        </span>
      ) : (
        <Chevron />
      )}
    </Link>
  );
}
