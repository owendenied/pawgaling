import { HeartPulse, Siren } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Page } from "@/components/shell/page";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CheckResult, SymptomCheck } from "@/lib/types/check";
import type { MediaKind } from "@/lib/types/media";
import type { Pet } from "@/lib/types/pet";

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

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-lg font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

/** Safety rule: a person who was bitten goes to an Animal Bite Treatment Center too. */
function BiteNotice({ pet }: { pet: Pet }) {
  return (
    <div
      role="note"
      className="flex gap-3 rounded-2xl border-2 border-ink bg-card p-4"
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

/** A result in the calm results mood, with the disclaimer built into the card. */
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
    <Page mood="results" title={`${pet.name}'s check`} description={when}>
      <div className="flex flex-col gap-6">
        {bitten && <BiteNotice pet={pet} />}
        <Card>
          <CardHeader className="justify-items-start">
            <UrgencyBadge urgency={result.urgency} />
            {ai && <CardTitle className="mt-2 text-xl">{ai.summary}</CardTitle>}
          </CardHeader>
          {ai && (
            <CardContent className="flex flex-col gap-6">
              <Part title="Why">
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  {ai.reasoning.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </Part>
              {media.video ? (
                <Part
                  title={
                    ai.moments.length > 0
                      ? "What we noticed in the video"
                      : "Your video"
                  }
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
                  <Part title="What we noticed in the video">
                    <ul className="flex flex-col gap-2">
                      {ai.moments.map((moment) => (
                        <li key={moment.time} className="flex gap-3">
                          <span className="rounded-lg bg-muted px-2 font-extrabold">
                            {moment.time}
                          </span>
                          {moment.observation}
                        </li>
                      ))}
                    </ul>
                  </Part>
                )
              )}
              {media.photo && (
                <Part title="Your photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link */}
                  <img
                    src={media.photo}
                    alt={`Your photo of ${pet.name}`}
                    className="max-h-72 rounded-2xl object-contain"
                  />
                </Part>
              )}
              <Part
                title={
                  result.urgency === "monitor"
                    ? "See a vet if:"
                    : "Go to a vet now if:"
                }
              >
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  {ai.watchFor.map((sign) => (
                    <li key={sign}>{sign}</li>
                  ))}
                </ul>
              </Part>
              <Part title="Next">
                <p>Check in again in {ai.followUp.checkInAfterHours} hours.</p>
              </Part>
              {(check.description || ai.voiceNote || media.voice_note) && (
                <Part title="What you told us">
                  <div className="flex flex-col gap-3">
                    {check.description && <p>“{check.description}”</p>}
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
                        <p lang="fil">“{ai.voiceNote.transcript}”</p>
                        <p className="mt-1 text-muted-foreground">
                          {ai.voiceNote.englishSummary}
                        </p>
                      </div>
                    )}
                  </div>
                </Part>
              )}
            </CardContent>
          )}
          <CardFooter>
            <ResultDisclaimer disclaimer={result.disclaimer} />
          </CardFooter>
        </Card>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/recovery/new?check=${check.id}`}
            className={buttonVariants({ size: "lg", className: "flex-1" })}
          >
            Start a recovery plan
          </Link>
          <Link
            href={`/summary/${check.id}`}
            className={buttonVariants({ size: "lg", variant: "secondary" })}
          >
            Make a vet summary
          </Link>
        </div>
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
