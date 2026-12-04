import Link from "next/link";

import { UrgencyNote } from "@/components/design/urgency-note";
import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import {
  BiteNotice,
  DeleteMedia,
  type ViewProps,
} from "@/components/check/result-views";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { formatDay } from "@/lib/format/dates";

import { DotList, PanelPart } from "./panel-parts";
import { ResultFilm } from "./result-film";
import { VoicePlayer } from "./voice-player";

// 8 → "0:08".
const length = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

/**
 * A check's result in the new look. The evidence stands on the stage:
 * the clip framed large with the moments the AI pointed out (or the
 * photo, or the pet when there's neither). The panel reads top down:
 * the urgency (icon, label and colour), the summary with the disclaimer
 * right under it, what to do next with the one main action, the signs
 * that mean a vet now (always in full), why, what the owner told us,
 * and Ask.
 *
 * The main action follows the urgency, as in the classic look: "See a
 * vet within 24–48 hours" leads with the vet summary, "Monitor at home"
 * with a recovery plan (or the plan already running).
 */
export function CheckResult({
  pet,
  check,
  result,
  bitten,
  when,
  media = {},
  hasActivePlan = false,
  deletable = false,
  askPanel,
}: ViewProps) {
  const ai = result.ai;
  const vetFirst = result.urgency === "see_vet_soon";
  const summary = {
    href: `/summary/${check.id}`,
    label: vetFirst ? "Make a vet summary" : "Vet summary",
  };
  const plan = hasActivePlan
    ? { href: `/recovery?pet=${pet.id}`, label: `See ${pet.name}'s plan` }
    : {
        href: `/recovery/new?check=${check.id}`,
        label: "Start a recovery plan",
      };
  const video = check.media.find((item) => item.kind === "video");
  const seconds = video?.durationSeconds ?? null;
  const title = `${pet.name}'s check`;

  const stage = media.video ? (
    <div className="pt-1.5 pb-[26px] lg:mx-auto lg:w-full lg:max-w-[820px] lg:px-16 lg:py-0 xl:px-0">
      <ResultFilm
        url={media.video}
        moments={ai?.moments ?? []}
        durationSeconds={seconds}
        name={pet.name}
        title={`${pet.name}'s clip`}
        meta={seconds === null ? when : `${when} · ${length(seconds)}`}
        footer={
          deletable ? (
            <DeleteMedia checkId={check.id} kind="video" />
          ) : undefined
        }
      />
    </div>
  ) : media.photo ? (
    <figure className="px-3 pt-1.5 pb-[26px] lg:mx-auto lg:w-full lg:max-w-[820px] lg:px-16 lg:py-0 xl:px-0">
      <figcaption className="flex items-baseline gap-2.5 px-3 pb-3.5 lg:px-0 lg:pb-4">
        <span className="font-heading text-[18px] font-semibold text-ink">
          {pet.name}&apos;s photo
        </span>
        <span className="text-[14px] font-bold text-paper-muted">{when}</span>
      </figcaption>
      {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link */}
      <img
        src={media.photo}
        alt={`Your photo of ${pet.name}`}
        className="max-h-[60vh] w-full rounded-3xl bg-ink object-contain"
      />
      {deletable && (
        <div className="mt-4 px-2 lg:px-0">
          <DeleteMedia checkId={check.id} kind="photo" />
        </div>
      )}
    </figure>
  ) : undefined;

  const told = ai && (check.description || ai.voiceNote || media.voice_note);

  return (
    <Page
      mood="results"
      title={title}
      stage={stage}
      heading={
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-heading text-[26px] leading-[1.15] font-semibold text-ink">
            {title}
          </h1>
          <span className="hidden shrink-0 text-[15px] font-bold text-paper-muted lg:inline">
            {formatDay(check.createdAt, new Date())}
          </span>
        </div>
      }
    >
      <div className="-mt-1.5">
        {bitten && (
          <div className="mb-4">
            <BiteNotice pet={pet} soft />
          </div>
        )}
        <UrgencyNote urgency={result.urgency} big />
        {ai && (
          <p className="mt-4 text-[17px] leading-[1.55] text-ink">
            {ai.summary}
          </p>
        )}
        <div className="mt-4">
          <ResultDisclaimer disclaimer={result.disclaimer} boxed />
        </div>
      </div>

      <div className="mt-7 divide-y-[1.5px] divide-paper-line border-t-[1.5px] border-paper-line [&>*:last-child]:pb-0">
        <PanelPart id="next" title="Next">
          {ai && (
            <p className="mt-2 type-body">
              {vetFirst
                ? `Take the vet summary to ${pet.name}'s visit. Until then, check in again in ${ai.followUp.checkInAfterHours} hours.`
                : `Check in again in ${ai.followUp.checkInAfterHours} hours.`}
            </p>
          )}
          {/* The screen's one main action, then the other. */}
          <div className="mt-4 grid gap-3.5">
            {(vetFirst ? [summary, plan] : [plan, summary]).map(
              (action, index) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className={buttonVariants({
                    size: "lg",
                    variant: index === 0 ? "default" : "secondary",
                  })}
                >
                  {action.label}
                </Link>
              ),
            )}
          </div>
        </PanelPart>

        {ai && (
          // Safety content: always shown in full, never folded away.
          <PanelPart
            id="watch-for"
            title={
              result.urgency === "monitor"
                ? "See a vet if"
                : "Go to a vet now if"
            }
          >
            <DotList items={ai.watchFor} />
          </PanelPart>
        )}

        {ai && (
          <PanelPart id="why" title="Why">
            <DotList items={ai.reasoning} />
          </PanelPart>
        )}

        {/* No clip to play (the demo's lost file, a check without one):
            the moments are a plain list, with the time as a quiet note. */}
        {ai && !media.video && ai.moments.length > 0 && (
          <PanelPart id="noticed" title="What we noticed">
            <DotList
              items={ai.moments.map(
                (moment) =>
                  `${moment.observation} (at ${moment.time} in the video)`,
              )}
            />
          </PanelPart>
        )}

        {told && (
          <PanelPart id="told" title="What you told us">
            {check.description && (
              <p className="mt-3 font-heading text-[19px] leading-[1.4] font-semibold text-ink">
                “{check.description}”
              </p>
            )}
            {ai.voiceNote && (
              <>
                <p
                  lang="fil"
                  className="mt-3 font-heading text-[19px] leading-[1.4] font-semibold text-ink"
                >
                  “{ai.voiceNote.transcript}”
                </p>
                <p className="mt-2 text-[14px] leading-[1.45] font-bold text-paper-muted">
                  {ai.voiceNote.englishSummary}
                </p>
              </>
            )}
            {media.voice_note && (
              <>
                <VoicePlayer url={media.voice_note} />
                {deletable && (
                  <DeleteMedia
                    checkId={check.id}
                    kind="voice_note"
                    className="mt-3"
                  />
                )}
              </>
            )}
          </PanelPart>
        )}

        {askPanel && <div className="py-7">{askPanel}</div>}
      </div>
    </Page>
  );
}
