"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";

import { UrgencyNote } from "@/components/design/urgency-note";
import { WatchIcon } from "@/components/icons/place-icons";
import { FlowStage } from "@/components/lambing/flow-stage";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { IconTile } from "@/components/ui/row";
import { BREATH_COUNT_SECONDS } from "@/lib/measurements/breaths";
import { cn } from "@/lib/utils";

import type { BreathCounterProps } from "./breath-counter";
import {
  CONTEXTS,
  readCount,
  savedLine,
  WHILE,
  type BreathCount,
} from "./use-breath-count";

const NOTE = "text-[14px] leading-normal font-bold text-muted";

/**
 * The breath count in the new look, as a flow beside the pet. The danger
 * signs come first, as in the classic look. Then one screen asks what
 * the pet is doing and holds the big tap circle (on the stage on
 * desktop), and the count ends on its own after 30 seconds with the
 * result in the panel, the danger signs still in view.
 */
export function BreathFlow({
  count,
  ...props
}: BreathCounterProps & { count: BreathCount }) {
  const { petId, name, dangerSigns, saving, history } = props;
  const { step, setStep, context, setContext, taps, left, result } = count;
  const { saved, pending, startedAt, tap, restart } = count;
  const closeHref = `/records?pet=${petId}`;
  const intro = "Half a minute, one tap for each breath in.";

  if (step === "safety") {
    return (
      <FlowShell
        petId={petId}
        closeHref={closeHref}
        mood="results"
        footer={
          <>
            <Link
              href={`/check/urgent?pet=${petId}&flags=breathing`}
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              Yes, {name} is
            </Link>
            <Button size="lg" onClick={() => setStep("count")}>
              No, count breaths
            </Button>
          </>
        }
      >
        <FlowQuestion
          stepKey="safety"
          title={`Count ${name}'s breaths`}
          description={intro}
        >
          <section
            aria-labelledby="breath-safety"
            className="rounded-[18px] bg-paper p-4"
          >
            <h2
              id="breath-safety"
              className="text-[16px] font-extrabold text-ink"
            >
              First: is {name} breathing like this?
            </h2>
            <p className="mt-2 text-[15px] leading-normal text-ink-soft">
              {dangerSigns}
            </p>
          </section>
          {history}
        </FlowQuestion>
      </FlowShell>
    );
  }

  if (step !== "result") {
    const started = startedAt !== null;
    const circle = (stage: boolean) => (
      <div className="flex flex-col items-center gap-4 text-center">
        <TapCircle
          taps={taps}
          started={started}
          ready={context !== null}
          name={name}
          onTap={tap}
          stage={stage}
        />
        <div>
          <p className="font-heading text-[18px] font-semibold text-ink tabular-nums">
            {started
              ? `${left} seconds left`
              : `${BREATH_COUNT_SECONDS} seconds`}
          </p>
          {!started && (
            <p className="mt-0.5 text-[14px] font-bold text-muted">
              The {BREATH_COUNT_SECONDS} seconds start with your first tap.
            </p>
          )}
        </div>
      </div>
    );
    return (
      <FlowShell petId={petId} closeHref={closeHref} mood="results">
        <FlowQuestion
          stepKey="count"
          title={`Count ${name}'s breaths`}
          description={intro}
        >
          <FlowStage inline={false}>
            <div className="absolute inset-0 flex items-center justify-center">
              {circle(true)}
            </div>
          </FlowStage>
          <div className="lg:hidden">{circle(false)}</div>
          <div>
            <ChoicePills
              legend={`${name} is`}
              name="breath-context"
              options={CONTEXTS}
              value={context}
              onChange={setContext}
              segmented
            />
            <p className={cn(NOTE, "mt-3")}>
              Only counts taken while {name} sleeps are compared with what
              healthy pets show.
            </p>
          </div>
        </FlowQuestion>
      </FlowShell>
    );
  }

  const { rule, comparable, tooFew } = readCount(count, props);
  const savedNote = savedLine({ saving, pending, saved });

  return (
    <FlowShell
      petId={petId}
      closeHref={closeHref}
      mood="results"
      footer={
        <>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              restart();
              // The new look asks what the pet is doing on the count
              // screen itself, so there is no separate step for it.
              setStep("count");
            }}
          >
            Count again
          </Button>
          <Link href={closeHref} className={buttonVariants({ size: "lg" })}>
            Done
          </Link>
        </>
      }
    >
      <FlowQuestion
        stepKey="result"
        title={
          tooFew
            ? "That count didn't come out right"
            : `${result} breaths a minute`
        }
        description={
          tooFew
            ? "Count again, tapping once for each breath in."
            : context && `Counted ${WHILE[context]}.`
        }
      >
        {!tooFew && result !== null && (
          // Desktop: the count stays on the stage, still now.
          <FlowStage inline={false}>
            <div className="absolute inset-0 flex items-center justify-center">
              <Dial stage>
                <span className="font-heading text-[128px] leading-none font-semibold text-ink tabular-nums">
                  {result}
                </span>
                <span className="mt-2 text-[20px] font-extrabold text-muted">
                  breaths a minute
                </span>
              </Dial>
            </div>
          </FlowStage>
        )}
        {rule && (
          <div className="flex flex-col gap-2.5">
            <UrgencyNote urgency={rule.urgency} big />
            <p className="text-[16px] leading-normal text-ink-soft">
              {rule.message}
            </p>
          </div>
        )}
        {!tooFew && !comparable && (
          <p className={NOTE}>
            {context === "asleep"
              ? "Counts are compared only for pets a year or older."
              : `Only counts taken while ${name} sleeps are compared with what healthy pets show.`}
          </p>
        )}

        {/* The danger signs stay in view whatever the count, in the calm
            "watch for" style of a result: not an emergency yet. */}
        <section
          aria-labelledby="breath-watch"
          className="rounded-[18px] bg-paper p-4"
        >
          <h2
            id="breath-watch"
            className="flex items-center gap-3 text-[16px] font-extrabold text-ink"
          >
            <IconTile tone="papaya">
              <WatchIcon />
            </IconTile>
            Go to a vet now if:
          </h2>
          <p className="mt-2.5 text-[15px] leading-normal text-ink-soft">
            {/* The rule asks it as a question; here it is a list of signs. */}
            {dangerSigns.replace(/\?$/, ".")}
          </p>
        </section>

        {savedNote && <p className={NOTE}>{savedNote}</p>}
        {history}
      </FlowQuestion>
    </FlowShell>
  );
}

/**
 * The round face the count sits on: a white disc in a ube halo. The
 * halo's ring is drawn by the caller (the countdown) or left plain.
 */
function Dial({
  stage = false,
  ring,
  children,
}: {
  stage?: boolean;
  ring?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative rounded-full bg-ube-tint shadow-[0_40px_80px_-40px_rgb(43_40_64/0.45)]",
        stage ? "size-[400px] p-5" : "size-[272px] p-3.5",
      )}
    >
      {ring}
      <div className="flex size-full flex-col items-center justify-center rounded-full bg-snow shadow-[inset_0_0_0_2px_var(--color-paper-line)]">
        {children}
      </div>
    </div>
  );
}

/**
 * The tap target: the count so far on a big round face, with the 30
 * seconds running down around it once the first tap starts them. It
 * waits until the owner has said what the pet is doing.
 */
function TapCircle({
  taps,
  started,
  ready,
  name,
  onTap,
  stage,
}: {
  taps: number;
  started: boolean;
  ready: boolean;
  name: string;
  onTap: () => void;
  stage: boolean;
}) {
  const ring = (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 size-full -rotate-90"
    >
      {started ? (
        // Runs down with the countdown: linear, as a clock does.
        <motion.circle
          cx="50"
          cy="50"
          r="46.5"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="stroke-ube"
          initial={{ pathLength: 1 }}
          animate={{ pathLength: 0 }}
          transition={{ duration: BREATH_COUNT_SECONDS, ease: "linear" }}
        />
      ) : (
        <circle
          cx="50"
          cy="50"
          r="46.5"
          fill="none"
          strokeWidth="2.5"
          className={ready ? "stroke-ube" : "stroke-transparent"}
        />
      )}
    </svg>
  );

  return (
    <Dial stage={stage} ring={ring}>
      <button
        type="button"
        onClick={onTap}
        disabled={!ready}
        aria-label={
          ready ? `Breath. ${taps} so far` : `First, say what ${name} is doing`
        }
        className="flex size-full flex-col items-center justify-center rounded-full outline-hidden transition-transform duration-100 ease-out select-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] disabled:cursor-not-allowed"
      >
        <span
          className={cn(
            "font-heading leading-none font-semibold tabular-nums",
            stage ? "text-[128px]" : "text-[96px]",
            ready ? "text-ink" : "text-paper-faint",
          )}
        >
          {taps}
        </span>
        <span
          className={cn(
            "mt-2 max-w-[80%] font-extrabold text-muted",
            stage ? "text-[20px]" : "text-[17px]",
          )}
        >
          {ready
            ? "Tap for each breath in"
            : `First, say what ${name} is doing`}
        </span>
      </button>
    </Dial>
  );
}
