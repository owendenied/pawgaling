"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { UrgencyBadge } from "@/components/design/urgency-badge";
import { WatchIcon } from "@/components/icons/place-icons";
import { useLambing } from "@/components/lambing/look-context";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { IconTile } from "@/components/ui/row";
import { BREATH_COUNT_SECONDS } from "@/lib/measurements/breaths";
import type { Species } from "@/lib/types/common";
import type { MeasurementRule } from "@/lib/types/measurements";

import { BreathFlow } from "./breath-flow";
import {
  CONTEXTS,
  readCount,
  savedLine,
  useBreathCount,
  WHILE,
} from "./use-breath-count";

export interface BreathCounterProps {
  petId: string;
  name: string;
  species: Species;
  ageMonths: number;
  rules: readonly MeasurementRule[];
  /** The breathing red-flag rule's signs, in its own words. */
  dangerSigns: string;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** The new look only: the pet's recent counts, shown in the panel. */
  history?: ReactNode;
}

/**
 * Counting breaths by tapping, in the calm results mood:
 *
 * 1. The breathing danger signs first, from the red-flag rule: a yes goes
 *    straight to emergency mode, with no count.
 * 2. Whether the pet is asleep, resting or awake; asleep is the one the
 *    rules compare.
 * 3. Thirty seconds, one tap per breath in.
 * 4. The count in plain words. Over a cited rule's line, the urgency
 *    card says to see a vet within 24–48 hours; otherwise no badge and
 *    never "normal" or "fine". The danger signs stay in view either way.
 *
 * An owner's count is saved; the demo's isn't. The new look asks steps
 * 2 and 3 on one screen (see `BreathFlow`).
 */
export function BreathCounter(props: BreathCounterProps) {
  const { petId, name, dangerSigns, saving } = props;
  const count = useBreathCount(props);
  const lambing = useLambing() !== null;
  const { step, setStep, context, setContext, taps, left, result } = count;
  const { saved, pending, startedAt, tap, restart } = count;

  if (lambing) return <BreathFlow {...props} count={count} />;

  if (step === "safety") {
    return (
      <section aria-labelledby="breath-safety" className="surface p-5 md:p-6">
        <h2 id="breath-safety" className="type-section text-ink">
          First: is {name} breathing like this?
        </h2>
        <p className="mt-2 type-body">{dangerSigns}</p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/check/urgent?pet=${petId}&flags=breathing`}
            className={buttonVariants({ variant: "secondary", size: "lg" })}
          >
            Yes
          </Link>
          <Button size="lg" onClick={() => setStep("context")}>
            No, count breaths
          </Button>
        </div>
      </section>
    );
  }

  if (step === "context") {
    return (
      <section aria-labelledby="breath-context" className="surface p-5 md:p-6">
        <h2 id="breath-context" className="type-section text-ink">
          What is {name} doing?
        </h2>
        <p className="mt-2 type-body">
          Count while {name} sleeps if you can: breathing is slowest and
          steadiest then, and only those counts are compared with what healthy
          pets show.
        </p>
        <div className="mt-4">
          <ChoicePills
            legend={`${name} is`}
            name="breath-context"
            options={CONTEXTS}
            value={context}
            onChange={setContext}
          />
        </div>
        <Button
          size="lg"
          className="mt-5"
          disabled={!context}
          onClick={() => setStep("count")}
        >
          Continue
        </Button>
      </section>
    );
  }

  if (step === "count") {
    return (
      <section
        aria-labelledby="breath-count"
        className="flex flex-col items-center gap-5 surface p-5 text-center md:p-6"
      >
        <h2 id="breath-count" className="type-section text-ink">
          Tap once each time {name}&apos;s chest rises
        </h2>
        <p className="type-body">
          {startedAt === null
            ? `The ${BREATH_COUNT_SECONDS} seconds start with your first tap.`
            : `${left} seconds left`}
        </p>
        <button
          type="button"
          onClick={tap}
          aria-label={`Breath. ${taps} so far`}
          className="flex size-48 press flex-col items-center justify-center rounded-full bg-ube font-heading text-white outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <span className="text-[56px] leading-none font-semibold tabular-nums">
            {taps}
          </span>
          <span className="mt-1 text-[15px] font-semibold tracking-[0.06em] uppercase">
            Tap
          </span>
        </button>
      </section>
    );
  }

  const { rule, comparable, tooFew } = readCount(count, props);

  return (
    <section aria-labelledby="breath-result" className="surface p-5 md:p-6">
      <div aria-live="polite">
        {tooFew ? (
          <h2 id="breath-result" className="type-section text-ink">
            That count didn&apos;t come out right. Count again, tapping once for
            each breath in.
          </h2>
        ) : (
          <h2 id="breath-result" className="type-section text-ink">
            Recorded: {result} breaths a minute {context && WHILE[context]}.
          </h2>
        )}
      </div>

      {rule && (
        <div className="mt-4 flex flex-col items-start gap-2">
          <UrgencyBadge urgency={rule.urgency} />
          <p className="type-body">{rule.message}</p>
        </div>
      )}
      {!tooFew && !comparable && (
        <p className="mt-3 type-body text-muted">
          {context === "asleep"
            ? `Counts are compared only for pets a year or older.`
            : `Only counts taken while ${name} sleeps are compared with what healthy pets show.`}
        </p>
      )}

      {/* The danger signs stay in view whatever the count, in the same
          calm "watch for" style as a result: not an emergency yet. */}
      <div className="mt-5 rounded-2xl bg-cloud p-4">
        <p className="flex items-center gap-3 font-extrabold text-ink">
          <IconTile tone="papaya">
            <WatchIcon />
          </IconTile>
          Go to a vet now if:
        </p>
        <p className="mt-2 type-body">
          {/* The rule asks it as a question; here it is a list of signs. */}
          {dangerSigns.replace(/\?$/, ".")}
        </p>
      </div>

      <p className="mt-4 type-caption text-muted">
        {savedLine({ saving, pending, saved })}
      </p>

      <Button variant="secondary" className="mt-4" onClick={restart}>
        Count again
      </Button>
    </section>
  );
}
