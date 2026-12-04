import { ArrowDown, ArrowUp, Minus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { UrgencyNote } from "@/components/design/urgency-note";
import type { Trend } from "@/components/recovery/timeline-model";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import type { CheckInResult as Result } from "@/lib/types/recovery";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";
import { cn } from "@/lib/utils";

import { CheckInPair, type PairSide } from "./check-in-pair";
import { DotList, PanelPart } from "./panel-parts";
import { VoicePlayer } from "./voice-player";

// Icon, label and colour together, as on the story.
const TRENDS: Record<
  Trend,
  { icon: LucideIcon; label: string; pill: string; dot: string }
> = {
  better: {
    icon: ArrowUp,
    label: "Better",
    pill: "bg-calamansi-tint text-calamansi-ink",
    dot: "bg-calamansi",
  },
  same: {
    icon: Minus,
    label: "About the same",
    pill: "bg-paper text-ink",
    dot: "bg-paper-deep",
  },
  worse: {
    icon: ArrowDown,
    label: "Worse",
    pill: "bg-papaya-tint text-papaya-ink",
    dot: "bg-papaya",
  },
};

/**
 * A check-in's result in the new look. The stage holds then and now: the
 * clip that started the plan beside this check-in's. The panel reads top
 * down: the trend, the urgency (icon, label and colour), what changed,
 * the disclaimer right under it in both languages, the signs that mean a
 * vet (always in full) and the way back to the plan.
 *
 * A plain line says so when Pawgaling raised the urgency. A go_now result
 * never gets here: it renders the emergency screen.
 */
export function CheckInResult({
  pet,
  checkInId,
  result,
  before,
  when,
  then,
  now,
  voiceNote,
  files,
}: {
  pet: { id: string; name: string };
  checkInId: string;
  result: Result;
  /** The plan's urgency before this check-in. */
  before: Urgency;
  /** "Yesterday, 6:20 PM". */
  when: string;
  then: PairSide;
  now: PairSide;
  /** A signed link to a voice note sent with the check-in, if any. */
  voiceNote: string | null;
  /** Deleting the check-in's files, for an owner. */
  files?: ReactNode;
}) {
  const ai = result.ai;
  const trend = ai ? TRENDS[ai.trend] : null;
  const raised =
    URGENCY_LEVELS.indexOf(result.urgency) < URGENCY_LEVELS.indexOf(before);
  const title = `${pet.name}'s check-in`;

  return (
    <Page
      mood="results"
      title={title}
      stage={
        <CheckInPair name={pet.name} then={then} now={now} footer={files} />
      }
      heading={
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-heading text-[26px] leading-[1.15] font-semibold text-ink">
            {title}
          </h1>
          <span className="hidden shrink-0 text-[15px] font-bold text-paper-muted lg:inline">
            {when}
          </span>
        </div>
      }
    >
      <div className="-mt-2">
        {trend && (
          <p
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full pr-3.5 pl-1.5 font-heading text-[17px] font-semibold",
              trend.pill,
            )}
          >
            <span
              className={cn(
                "flex size-[30px] items-center justify-center rounded-full text-ink",
                trend.dot,
              )}
            >
              <trend.icon
                aria-hidden
                className="size-[18px]"
                strokeWidth={2.4}
              />
            </span>
            {trend.label}
          </p>
        )}
        <UrgencyNote urgency={result.urgency} className="mt-4" />
        {raised && (
          <p className="mt-3 text-[15px] leading-snug font-extrabold text-ink">
            Pawgaling raised the urgency because {pet.name} isn&apos;t
            improving.
          </p>
        )}
        {ai && (
          <DotList
            items={[ai.summary, ...ai.observations]}
            className="mt-[18px]"
          />
        )}
        {voiceNote && <VoicePlayer url={voiceNote} />}
        <div className="mt-[18px]">
          <ResultDisclaimer disclaimer={result.disclaimer} boxed />
        </div>
      </div>

      <div className="mt-7 border-t-[1.5px] border-paper-line">
        {ai && (
          // Safety content: always shown in full, never folded away.
          <PanelPart
            id="watch-for"
            title={
              result.urgency === "monitor"
                ? "See a vet if"
                : "Go to a vet now if"
            }
            className="pb-0"
          >
            <DotList items={ai.watchFor} />
          </PanelPart>
        )}
        <Link
          // Names the check-in, so its stop on the timeline can pop in.
          href={`/recovery?pet=${pet.id}&done=${checkInId}`}
          className={buttonVariants({
            size: "lg",
            className: cn("w-full", ai ? "mt-6" : "mt-7"),
          })}
        >
          Back to the plan
        </Link>
      </div>
    </Page>
  );
}
