import { HeartPulse, Siren } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { deleteCheckMedia } from "@/app/(app)/check/actions";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { UrgencyMeter } from "@/components/design/urgency-meter";
import { WatchIcon } from "@/components/icons/place-icons";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { IconTile } from "@/components/ui/row";
import type { CheckResult, SymptomCheck } from "@/lib/types/check";
import type { MediaKind } from "@/lib/types/media";
import type { Pet } from "@/lib/types/pet";
import { getLook } from "@/lib/design/get-look";
import { cn } from "@/lib/utils";

import { EmergencyScreen } from "@/components/lambing/emergency-screen";

import { ClipMoments } from "./clip-moments";
import { ResultDisclaimer } from "./result-disclaimer";

// A map of nearby clinics; the phone decides what "near" means.
const NEARBY_VETS_URL =
  "https://www.google.com/maps/search/?api=1&query=veterinary%20clinic";

// The same for Animal Bite Treatment Centers, the DOH-listed clinics
// where people go after an animal bite.
const NEARBY_BITE_CENTERS_URL =
  "https://www.google.com/maps/search/?api=1&query=animal%20bite%20treatment%20center";

export interface ViewProps {
  pet: Pet;
  check: SymptomCheck;
  result: CheckResult;
  /** Someone was bitten: also point them to an Animal Bite Treatment Center. */
  bitten: boolean;
  when: string;
  /** Signed links to the check's files; none in the demo. */
  media?: Partial<Record<MediaKind, string>>;
  /**
   * Whether the pet already has an active recovery plan. A pet has one
   * at a time, so the result links to it instead of offering a new one.
   */
  hasActivePlan?: boolean;
  /** The owner may delete the check's files (never in the demo). */
  deletable?: boolean;
  /** "Ask about {name}", last in the main column. */
  askPanel?: ReactNode;
}

const MEDIA_NAMES: Record<MediaKind, string> = {
  video: "video",
  photo: "photo",
  voice_note: "voice note",
};

/**
 * Deletes one of the check's files after asking. The privacy page promises
 * owners can delete any photo or video they shared.
 */
export function DeleteMedia({
  checkId,
  kind,
  className,
}: {
  checkId: string;
  kind: MediaKind;
  className?: string;
}) {
  const name = MEDIA_NAMES[kind];
  return (
    <ConfirmDeleteButton
      label={`Delete ${name}`}
      title={`Delete this ${name}?`}
      description={
        kind === "voice_note"
          ? "The voice note is removed from Pawgaling for good. The result and its transcript stay. This can't be undone."
          : `The ${name} is removed from Pawgaling for good. The result stays, and later check-ins compare against the written result instead. This can't be undone.`
      }
      confirmLabel={`Delete ${name}`}
      action={deleteCheckMedia.bind(null, checkId, kind)}
      className={className}
    />
  );
}

function Part({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="type-section text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** Safety rule: a person who was bitten goes to an Animal Bite Treatment Center too. */
export function BiteNotice({
  pet,
  soft = false,
}: {
  pet: Pet;
  /** The new look: a paper-line rim instead of an ink border. */
  soft?: boolean;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex gap-3 bg-snow p-4",
        soft
          ? "rounded-[18px] text-[15px] leading-normal text-ink ring-2 ring-paper-line ring-inset"
          : "rounded-card border-2 border-ink",
      )}
    >
      <HeartPulse aria-hidden className="mt-0.5 size-5 shrink-0" />
      {/* The sentence stands on its own, so it works without Maps. The
          link is inline, never a second button beside "Go to a vet now". */}
      <p>
        <span className="font-extrabold">Someone was bitten.</span> They should
        go to an Animal Bite Treatment Center today, and {pet.name} should see a
        vet too.{" "}
        <a
          href={NEARBY_BITE_CENTERS_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-sm font-extrabold underline underline-offset-4 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        >
          Find a bite center near you
          <span className="sr-only"> (opens a map)</span>
        </a>
      </p>
    </div>
  );
}

/**
 * A result in the calm results mood, laid out to scan: the urgency badge
 * and summary on top with the disclaimer under them, then why, then the
 * signs to watch for (never folded away) and what's next with the one
 * main action; then what we noticed and what the owner told us.
 *
 * The main action follows the urgency. "See a vet within 24–48 hours"
 * leads with the vet summary, since the next step is the vet; "Monitor at
 * home" leads with a recovery plan. A pet with a plan already gets a link
 * to it, because it can only have one at a time.
 *
 * On desktop the signs to watch for, what's next and the actions sit in
 * a rail beside the result, so they stay in view while the owner reads.
 * On phones they come after the result card and its reasons, before the
 * detail.
 */
export function ResultView({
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
  return (
    <Page mood="results" title={`${pet.name}'s check`} description={when} wide>
      {/* One column on phones, in the order the classes give; from
          1024px the first group is the main column and the second the
          rail. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-10">
        <div className="contents lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:gap-8">
          {bitten && (
            <div className="order-1">
              <BiteNotice pet={pet} />
            </div>
          )}
          <Card className="order-1 gap-4">
            <CardHeader className="justify-items-start gap-3">
              <UrgencyMeter
                urgency={result.urgency}
                className="mb-1 w-full max-w-xs"
              />
              <UrgencyBadge urgency={result.urgency} />
              {ai && <CardTitle className="text-ink">{ai.summary}</CardTitle>}
            </CardHeader>
            <CardFooter className="mt-1 bg-cloud">
              <ResultDisclaimer disclaimer={result.disclaimer} />
            </CardFooter>
          </Card>

          {ai && (
            <Part title="Why" className="order-2">
              <ul className="flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
                {ai.reasoning.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </Part>
          )}

          {ai &&
            (media.video ? (
              <Part
                title={ai.moments.length > 0 ? "What we noticed" : "Your video"}
                className="order-4"
              >
                <ClipMoments
                  url={media.video}
                  moments={ai.moments}
                  durationSeconds={video?.durationSeconds ?? null}
                  name={pet.name}
                />
                {deletable && <DeleteMedia checkId={check.id} kind="video" />}
              </Part>
            ) : (
              // No clip to play (the demo, or one that's gone): the moments
              // are a plain list, with the time as a quiet note rather
              // than a chip that looks like it would jump somewhere.
              ai.moments.length > 0 && (
                <Part title="What we noticed" className="order-4">
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
                    {ai.moments.map((moment) => (
                      <li key={moment.time}>
                        {moment.observation}{" "}
                        <span className="text-muted tabular-nums">
                          (at {moment.time} in the video)
                        </span>
                      </li>
                    ))}
                  </ul>
                </Part>
              )
            ))}

          {ai && media.photo && (
            <Part title="Your photo" className="order-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link */}
              <img
                src={media.photo}
                alt={`Your photo of ${pet.name}`}
                className="max-h-72 self-start rounded-card object-contain"
              />
              {deletable && <DeleteMedia checkId={check.id} kind="photo" />}
            </Part>
          )}
        </div>

        <div className="order-3 flex flex-col gap-8 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {ai && (
            // Safety content: always shown in full, as a plain list on a
            // quiet block, the same as on a recovery plan. Not boxes: they
            // read as options to pick.
            <section className="surface p-5">
              <h2 className="flex items-center gap-3 type-section text-ink">
                <IconTile tone="papaya">
                  <WatchIcon />
                </IconTile>
                {result.urgency === "monitor"
                  ? "See a vet if:"
                  : "Go to a vet now if:"}
              </h2>
              <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 type-body marker:text-muted">
                {ai.watchFor.map((sign) => (
                  <li key={sign}>{sign}</li>
                ))}
              </ul>
            </section>
          )}

          <Part title="Next">
            {ai && (
              <p className="type-body">
                {vetFirst
                  ? `Take the vet summary to ${pet.name}'s visit. Until then, check in again in ${ai.followUp.checkInAfterHours} hours.`
                  : `Check in again in ${ai.followUp.checkInAfterHours} hours.`}
              </p>
            )}
            {/* The screen's one main action, then the other. */}
            <div className="flex flex-col gap-3">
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
          </Part>
        </div>

        {ai && (check.description || ai.voiceNote || media.voice_note) && (
          <div className="order-4 lg:col-start-1 lg:row-start-2">
            <Part title="What you told us">
              <div className="flex flex-col gap-3 surface p-5">
                {check.description && (
                  <p className="type-body">“{check.description}”</p>
                )}
                {media.voice_note && (
                  <>
                    <audio
                      src={media.voice_note}
                      controls
                      aria-label="Your voice note"
                      className="w-full"
                    />
                    {deletable && (
                      <DeleteMedia checkId={check.id} kind="voice_note" />
                    )}
                  </>
                )}
                {ai.voiceNote && (
                  <div>
                    <p lang="fil" className="type-body">
                      “{ai.voiceNote.transcript}”
                    </p>
                    <p className="mt-1 type-caption text-muted">
                      {ai.voiceNote.englishSummary}
                    </p>
                  </div>
                )}
              </div>
            </Part>
          </div>
        )}

        {askPanel && (
          <div className="order-5 lg:col-start-1 lg:row-start-3">
            {askPanel}
          </div>
        )}
      </div>
    </Page>
  );
}

/**
 * Emergency mode: still and serious, no avatar or motion, and one clear
 * action. Small text is ink on the gumamela tint, never gumamela itself.
 */
export async function EmergencyView({
  pet,
  check,
  result,
  bitten,
}: Omit<ViewProps, "check" | "when" | "result"> & {
  /** Null when nothing was saved (the demo, or a save that failed). */
  check: SymptomCheck | null;
  /** A check's result, or a check-in's that turned urgent. */
  result: Pick<CheckResult, "redFlagMatches" | "disclaimer"> & {
    ai: { summary: string } | null;
  };
}) {
  const reasons = [
    ...result.redFlagMatches.map((match) => match.message),
    ...(result.ai ? [result.ai.summary] : []),
  ];
  // With nothing saved (the demo, or a save that failed), the pet's own
  // summary still gives the vet its history and medicines.
  const summary = {
    href: `/summary/${check ? check.id : pet.id}`,
    label: check ? "Make a vet summary" : `Open ${pet.name}'s vet summary`,
  };

  if ((await getLook()) === "lambing")
    return (
      <EmergencyScreen
        name={pet.name}
        reasons={reasons}
        bite={bitten ? <BiteNotice pet={pet} soft /> : undefined}
        mapUrl={NEARBY_VETS_URL}
        summary={summary}
        disclaimer={
          result.ai ? (
            <ResultDisclaimer disclaimer={result.disclaimer} boxed />
          ) : undefined
        }
      />
    );

  return (
    <Page mood="emergency" title={`${pet.name} needs a vet now`}>
      <div className="flex flex-col gap-5">
        {reasons.map((reason) => (
          <div
            key={reason}
            className="flex gap-3 rounded-2xl border-2 border-gumamela bg-gumamela-tint p-4 text-ink"
          >
            <Siren aria-hidden className="mt-0.5 size-5 shrink-0" />
            <p>{reason}</p>
          </div>
        ))}
        {bitten && <BiteNotice pet={pet} />}
        {/* The instruction stands on its own, so it works without Maps. */}
        <p className="text-[19px] leading-snug font-extrabold text-ink">
          Go to the nearest vet clinic or animal hospital now. Don&apos;t wait
          to see if it gets better.
        </p>
        <a
          href={NEARBY_VETS_URL}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({
            variant: "emergency",
            className: "w-full",
          })}
        >
          Go to a vet now
          <span className="sr-only"> (opens a map of nearby vets)</span>
        </a>
        <Link
          href={summary.href}
          className={buttonVariants({
            size: "lg",
            variant: "secondary",
            className: "w-full",
          })}
        >
          {summary.label}
        </Link>
        {result.ai && <ResultDisclaimer disclaimer={result.disclaimer} />}
      </div>
    </Page>
  );
}
