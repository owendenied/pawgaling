import { HeartPulse, Siren } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { CheckResult, SymptomCheck } from "@/lib/types/check";
import type { MediaKind } from "@/lib/types/media";
import type { Pet } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { ClipMoments } from "./clip-moments";
import { ResultDisclaimer } from "./result-disclaimer";

// A map of nearby clinics; the phone decides what "near" means.
const NEARBY_VETS_URL =
  "https://www.google.com/maps/search/?api=1&query=veterinary%20clinic";

interface ViewProps {
  pet: Pet;
  check: SymptomCheck;
  result: CheckResult;
  /** Someone was bitten: also point them to an Animal Bite Treatment Center. */
  bitten: boolean;
  when: string;
  /** Signed links to the check's files; none in the demo. */
  media?: Partial<Record<MediaKind, string>>;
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

/** A clip moment's timestamp, as a flat chip. */
function TimeChip({ time }: { time: string }) {
  return (
    <span className="inline-flex h-7 shrink-0 items-center rounded-full border-2 border-line bg-cloud px-2.5 text-sm font-extrabold text-ink tabular-nums">
      {time}
    </span>
  );
}

/** Safety rule: a person who was bitten goes to an Animal Bite Treatment Center too. */
function BiteNotice({ pet }: { pet: Pet }) {
  return (
    <div
      role="note"
      className="flex gap-3 rounded-2xl border-2 border-ink bg-snow p-4"
    >
      <HeartPulse aria-hidden className="mt-0.5 size-5 shrink-0" />
      <p>
        <span className="font-extrabold">Someone was bitten.</span> They should
        go to an Animal Bite Treatment Center today, and {pet.name} should see a
        vet too.
      </p>
    </div>
  );
}

/**
 * A result in the calm results mood, laid out to scan: the urgency badge
 * and summary on top with the disclaimer under them, then the signs to
 * watch for (never folded away) and what's next with the one main action,
 * start a recovery plan; then why, what we noticed and what the owner
 * told us.
 *
 * On desktop the signs to watch for, what's next and the actions sit in
 * a rail beside the result, so they stay in view while the owner reads.
 * On phones they come straight after the result card, before the detail.
 */
export function ResultView({
  pet,
  check,
  result,
  bitten,
  when,
  media = {},
}: ViewProps) {
  const ai = result.ai;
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
              <UrgencyBadge urgency={result.urgency} />
              {ai && <CardTitle className="text-ink">{ai.summary}</CardTitle>}
            </CardHeader>
            <CardFooter className="mt-1 bg-cloud">
              <ResultDisclaimer disclaimer={result.disclaimer} />
            </CardFooter>
          </Card>

          {ai && (
            <Part title="Why" className="order-3">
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
                className="order-3"
              >
                <ClipMoments
                  url={media.video}
                  moments={ai.moments}
                  durationSeconds={video?.durationSeconds ?? null}
                  name={pet.name}
                />
              </Part>
            ) : (
              ai.moments.length > 0 && (
                <Part title="What we noticed" className="order-3">
                  <ul className="flex flex-col gap-3">
                    {ai.moments.map((moment) => (
                      <li
                        key={moment.time}
                        className="flex items-start gap-3 type-body"
                      >
                        <TimeChip time={moment.time} />
                        <span className="pt-0.5">{moment.observation}</span>
                      </li>
                    ))}
                  </ul>
                </Part>
              )
            ))}

          {ai && media.photo && (
            <Part title="Your photo" className="order-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link */}
              <img
                src={media.photo}
                alt={`Your photo of ${pet.name}`}
                className="max-h-72 self-start rounded-card border-2 border-line object-contain"
              />
            </Part>
          )}
        </div>

        <div className="order-2 flex flex-col gap-8 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {ai && (
            // Safety content: always shown in full, as a plain list on a
            // quiet block, the same as on a recovery plan. Not boxes: they
            // read as options to pick.
            <section className="rounded-card bg-cloud p-5">
              <h2 className="type-section text-ink">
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
                Check in again in {ai.followUp.checkInAfterHours} hours.
              </p>
            )}
            {/* The screen's one main action, then the vet summary. */}
            <div className="flex flex-col gap-3">
              <Link
                href={`/recovery/new?check=${check.id}`}
                className={buttonVariants({ size: "lg" })}
              >
                Start a recovery plan
              </Link>
              <Link
                href={`/summary/${check.id}`}
                className={buttonVariants({ size: "lg", variant: "secondary" })}
              >
                Vet summary
              </Link>
            </div>
          </Part>
        </div>

        {ai && (check.description || ai.voiceNote || media.voice_note) && (
          <div className="order-3 lg:col-start-1 lg:row-start-2">
            <Part title="What you told us">
              <div className="flex flex-col gap-3 rounded-card border-2 border-line bg-cloud p-4">
                {check.description && (
                  <p className="type-body">“{check.description}”</p>
                )}
                {media.voice_note && (
                  <audio
                    src={media.voice_note}
                    controls
                    aria-label="Your voice note"
                    className="w-full"
                  />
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
      </div>
    </Page>
  );
}

/**
 * Emergency mode: still and serious, no avatar or motion, and one clear
 * action. Small text is ink on the gumamela tint, never gumamela itself.
 */
export function EmergencyView({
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
  return (
    <Page mood="emergency" title={`${pet.name} needs a vet now`}>
      <div className="flex flex-col gap-6">
        <p className="text-lg">
          Take {pet.name} to the nearest vet now, even if {pet.name} seems fine.
        </p>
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
        <p className="text-xl font-extrabold">
          Go to the nearest vet clinic or animal hospital now.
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
        {check && (
          <Link
            href={`/summary/${check.id}`}
            className={buttonVariants({
              size: "lg",
              variant: "secondary",
              className: "w-full",
            })}
          >
            Make a vet summary
          </Link>
        )}
        {result.ai && <ResultDisclaimer disclaimer={result.disclaimer} />}
      </div>
    </Page>
  );
}
