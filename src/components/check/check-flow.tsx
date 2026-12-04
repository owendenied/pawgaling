"use client";

import { CircleAlert } from "lucide-react";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { previewRedFlags, saveCheck } from "@/app/(app)/check/actions";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { useLambing } from "@/components/lambing/look-context";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { takeCheckDescription } from "@/lib/ask/prefill";
import { Button } from "@/components/ui/button";
import { mediaDuration } from "@/lib/media/duration";
import { uploadCheckMedia } from "@/lib/media/upload-media";
import type { BodyRegion } from "@/lib/types/body-regions";
import type { CheckAnswers, NewCheck } from "@/lib/types/check";

import { CaptureStep, type CheckMedia } from "./capture-step";
import { DescribeStep, describeReady, type Description } from "./describe-step";
import { PROBLEM_COPY, ProblemBack, TriageProblem } from "./triage-problem";
import {
  UrgentStep,
  type UrgentAnswer,
  type UrgentQuestion,
} from "./urgent-step";
import { triageStepIndex, triageStepLabels, useTriage } from "./use-triage";
import { WaitingStep } from "./waiting-step";
import { WhereStep } from "./where-step";

const STEPS = ["urgent", "capture", "describe", "where", "waiting"] as const;
type Step = (typeof STEPS)[number];

const TITLES: Record<Step, string> = {
  urgent: "Any urgent signs?",
  capture: "Show what's wrong",
  describe: "What's going on?",
  where: "Where does it hurt?",
  waiting: "Checking…",
};

// Step 1's form, so the footer's Continue can submit it from outside.
const URGENT_FORM = "urgent-signs";

/** Where the check goes once it's saved (or, in the demo, checked). */
type Outcome =
  { href: string; urgent: boolean; checkId: string | null } | { error: string };

/**
 * The symptom check, as a guided flow that takes over the screen: urgent
 * signs first, then capture, describe or voice, tap-to-point, and the
 * waiting state. Any red-flag match goes straight to emergency mode,
 * which is its own route and never renders inside the flow shell, so the
 * app's navigation comes back there. A signed-in owner's media is
 * uploaded, the check saved, then triaged while the waiting screen
 * follows each step; the demo saves nothing and ends on the pet's
 * recorded check.
 */
export function CheckFlow({
  petState,
  questions,
  saving,
  demoResultId,
  busyToday = false,
  earlierChecks = false,
  consentFirst = null,
  pastRegions = [],
}: {
  petState: PetStateInput;
  /** The red-flag questions for this pet's species. */
  questions: readonly UrgentQuestion[];
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** The recorded check the demo ends on. */
  demoResultId: string | null;
  /** True when today's triage quota is nearly used up. */
  busyToday?: boolean;
  /** The pet has checks to look back on, in the Journal. */
  earlierChecks?: boolean;
  /**
   * Where to agree to the current consent before filming, when the
   * owner's consent is from an older version. Asked after the urgent
   * signs, so an emergency is never held up by it.
   */
  consentFirst?: string | null;
  /** Regions affected in earlier checks or plans (highlighted softly in 3D). */
  pastRegions?: readonly BodyRegion[];
}) {
  const router = useRouter();
  const { pet } = petState;
  const [step, setStep] = useState<Step>("urgent");
  const lambing = useLambing() !== null;
  // Focus moves to each new step's heading, but not on first load.
  const [moved, setMoved] = useState(false);
  const [urgent, setUrgent] = useState<UrgentAnswer>(null);
  const [media, setMedia] = useState<CheckMedia | null>(null);
  const [description, setDescription] = useState<Description>({
    text: "",
    voiceNote: null,
    personBitten: null,
  });
  const [region, setRegion] = useState<BodyRegion | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // An urgent sign was ticked: while emergency mode loads, the screen is
  // still and plain (no pet, no steps, no tips), never the cheerful check.
  const [urgentSent, setUrgentSent] = useState(false);
  // The saved check that triage runs on; a retry never uploads again.
  const [savedId, setSavedId] = useState<string | null>(null);
  const triage = useTriage();
  const outcome = useRef<Promise<Outcome> | null>(null);
  const submittedFrom = useRef<Step>("where");
  // Where an urgent check goes if it can't be saved.
  const emergencyFallback = useRef<string | null>(null);
  // The waiting step may report done more than once; leave only once.
  const leaving = useRef(false);

  function go(next: Step) {
    setMoved(true);
    setStep(next);
    // A question from "Ask about {name}" starts an empty description.
    if (next === "describe" && description.text === "") {
      const asked = takeCheckDescription(pet.id);
      if (asked) setDescription((current) => ({ ...current, text: asked }));
    }
  }

  const answers: CheckAnswers = Object.fromEntries(
    questions.map(({ code }) => [
      code,
      Array.isArray(urgent) && urgent.includes(code),
    ]),
  );
  const bitten = description.personBitten ? "bitten=1" : "";
  const ticked = Array.isArray(urgent) ? urgent : [];
  // Emergency mode without saving anything: the demo's, and the fallback
  // when an urgent check can't be saved.
  const urgentHref = (flags: readonly string[]) =>
    `/check/urgent?pet=${pet.id}&flags=${flags.join(",")}${bitten && `&${bitten}`}`;

  // Uploads the clip or photo and the voice note, then saves the check.
  async function save(): Promise<Outcome> {
    const files: { kind: NewCheck["media"][number]["kind"]; blob: Blob }[] = [];
    if (media) files.push(media);
    if (description.voiceNote) {
      files.push({ kind: "voice_note", blob: description.voiceNote });
    }
    try {
      const uploaded = await Promise.all(
        files.map(async ({ kind, blob }) => ({
          kind,
          path: await uploadCheckMedia(blob),
          durationSeconds: kind === "photo" ? null : await mediaDuration(blob),
        })),
      );
      const saved = await saveCheck({
        petId: pet.id,
        description: description.text.trim(),
        bodyRegion: region,
        personBitten: description.personBitten ?? false,
        answers,
        media: uploaded,
      });
      return "error" in saved
        ? saved
        : {
            href: `/check/${saved.checkId}`,
            urgent: saved.urgent,
            checkId: saved.checkId,
          };
    } catch {
      return {
        error:
          "We couldn't save the check. Check your connection and try again.",
      };
    }
  }

  // The demo runs the same red-flag rules, then shows a recorded result.
  async function preview(): Promise<Outcome> {
    const flags = await previewRedFlags({
      petId: pet.id,
      answers,
      description: description.text,
    }).catch(() => []);
    return flags.length > 0
      ? { href: urgentHref(flags), urgent: true, checkId: null }
      : {
          href: `/check/${demoResultId}${bitten && `?${bitten}`}`,
          urgent: false,
          checkId: null,
        };
  }

  const leave = useCallback(async () => {
    if (leaving.current || !outcome.current) return;
    leaving.current = true;
    const result = await outcome.current;
    if ("error" in result && emergencyFallback.current) {
      // An urgent sign never waits on a failed save.
      router.push(emergencyFallback.current);
      return;
    }
    if ("error" in result) {
      leaving.current = false;
      outcome.current = null;
      setProblem(result.error);
      setStep(submittedFrom.current);
      return;
    }
    router.push(result.href);
  }, [router]);

  async function analyze(checkId: string) {
    if (await triage.run(checkId)) router.push(`/check/${checkId}`);
  }

  function submit(from: Step) {
    setUrgentSent(ticked.length > 0);
    submittedFrom.current = from;
    emergencyFallback.current = ticked.length > 0 ? urgentHref(ticked) : null;
    setProblem(null);
    go("waiting");
    const pending = saving ? save() : preview();
    outcome.current = pending;
    void pending.then((result) => {
      if ("error" in result) {
        // The demo's timer ends its wait; an owner's failed save shows now.
        if (saving) void leave();
      } else if (result.urgent) {
        // An emergency doesn't wait for anything else.
        void leave();
      } else if (result.checkId) {
        setSavedId(result.checkId);
        void analyze(result.checkId);
      }
    });
  }

  const look = media
    ? `Looking at the ${media.kind}`
    : description.voiceNote
      ? "Listening to your voice note"
      : "Reading your description";

  // Once anything is entered, closing asks first.
  const entered =
    urgent !== null ||
    media !== null ||
    description.text.trim() !== "" ||
    description.voiceNote !== null ||
    description.personBitten !== null ||
    region !== null;

  // Back lives in the header, so each step's bar has one main button.
  const BACK: Partial<Record<Step, Step>> = {
    capture: "urgent",
    describe: "capture",
    where: "describe",
  };
  const backTo = BACK[step];

  const footer =
    step === "urgent" ? (
      <Button
        type="submit"
        form={URGENT_FORM}
        size="lg"
        disabled={urgent === null}
      >
        Continue
      </Button>
    ) : step === "capture" ? (
      <>
        {lambing ? (
          // The new look: a quiet text action under Continue.
          <button
            type="button"
            onClick={() => go("describe")}
            className="self-center rounded-lg p-1.5 font-heading text-[16px] font-semibold text-ube-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            Skip, I&apos;ll describe it
          </button>
        ) : (
          <Button size="lg" variant="ghost" onClick={() => go("describe")}>
            Skip
          </Button>
        )}
        <Button size="lg" disabled={!media} onClick={() => go("describe")}>
          Continue
        </Button>
      </>
    ) : step === "describe" ? (
      <Button
        size="lg"
        disabled={!describeReady(description)}
        onClick={() => go("where")}
      >
        Continue
      </Button>
    ) : step === "waiting" && lambing && savedId && triage.problem ? (
      // The new look: the problem's buttons sit in the bottom bar.
      <>
        <ProblemBack
          href={`/journal?pet=${pet.id}&show=checks`}
          label="Earlier checks"
          main={!PROBLEM_COPY[triage.problem].retry}
        />
        {PROBLEM_COPY[triage.problem].retry && (
          <Button size="lg" onClick={() => void analyze(savedId)}>
            Try again
          </Button>
        )}
      </>
    ) : step === "where" ? (
      <Button size="lg" onClick={() => submit("where")}>
        Check {pet.name}
      </Button>
    ) : undefined;

  return (
    <FlowShell
      petId={pet.id}
      closeHref={`/home?pet=${pet.id}`}
      closeLabel="Close the check"
      confirmClose={
        !entered
          ? undefined
          : step === "waiting"
            ? {
                title: "Leave the check?",
                description:
                  "If it's already saved, you can finish it later from Earlier checks.",
              }
            : {
                title: "Leave the check?",
                description: "What you've entered so far won't be kept.",
              }
      }
      progress={{
        value: STEPS.indexOf(step),
        max: STEPS.length,
        label: "Symptom check",
      }}
      aside={
        <span className="block max-w-28 truncate font-heading text-[17px] font-semibold text-ink md:max-w-48">
          {pet.name}
        </span>
      }
      onBack={backTo ? () => go(backTo) : undefined}
      footer={footer}
      // An urgent sign sends the pet off the stage until emergency mode.
      petAway={
        (step === "urgent" && Array.isArray(urgent)) ||
        (step === "waiting" && urgentSent)
      }
      examining={
        step === "waiting" && !urgentSent && !(savedId && triage.problem)
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        <FlowQuestion
          key={step}
          stepKey={step}
          focusOnMount={moved}
          title={
            step === "waiting"
              ? urgentSent
                ? "One moment"
                : lambing && savedId && triage.problem
                  ? PROBLEM_COPY[triage.problem].title
                  : `Checking ${pet.name}…`
              : TITLES[step]
          }
        >
          {problem && (
            <p
              role="alert"
              className="flex gap-2 rounded-2xl border-2 border-ink bg-snow p-4 font-semibold text-ink"
            >
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              {problem}
            </p>
          )}
          {busyToday && step === "urgent" && (
            <p className="rounded-2xl bg-sky-tint p-4 font-semibold text-sky-ink">
              Symptom checks are busy today. If yours can&apos;t finish right
              away, it stays saved so you can try again.
            </p>
          )}
          {step === "urgent" && (
            <>
              <UrgentStep
                formId={URGENT_FORM}
                name={pet.name}
                questions={questions}
                value={urgent}
                onChange={setUrgent}
                onContinue={() =>
                  ticked.length > 0
                    ? submit("urgent")
                    : consentFirst
                      ? router.push(consentFirst)
                      : go("capture")
                }
              />
              {earlierChecks && (
                <Link
                  href={`/journal?pet=${pet.id}&show=checks`}
                  className="self-center rounded-lg px-2 py-1 font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
                >
                  Earlier checks
                </Link>
              )}
            </>
          )}
          {step === "capture" && (
            <CaptureStep
              media={media}
              onMedia={setMedia}
              onContinue={() => go("describe")}
              actions={false}
            />
          )}
          {step === "describe" && (
            <DescribeStep
              value={description}
              onChange={(changes) =>
                setDescription((current) => ({ ...current, ...changes }))
              }
            />
          )}
          {step === "where" && (
            <WhereStep
              petState={petState}
              region={region}
              pastRegions={pastRegions}
              onRegion={setRegion}
            />
          )}
          {step === "waiting" && urgentSent && (
            <p role="status" className="type-body">
              Getting the next steps ready…
            </p>
          )}
          {step === "waiting" &&
            !urgentSent &&
            (savedId && triage.problem ? (
              <TriageProblem
                problem={triage.problem}
                name={pet.name}
                petId={pet.id}
                onRetry={() => void analyze(savedId)}
                titled={false}
                actions={false}
              />
            ) : saving ? (
              <WaitingStep
                petState={petState}
                steps={["Saving your check", ...triageStepLabels(look)]}
                current={savedId ? 1 + triageStepIndex(triage.step) : 0}
              />
            ) : (
              <WaitingStep
                petState={petState}
                steps={[
                  "Checking for urgent signs",
                  // Without a clip or voice note, `look` already reads the
                  // description; don't say it twice.
                  ...(media || description.voiceNote
                    ? [look, "Reading what you told us"]
                    : [look]),
                  "Writing up what we found",
                ]}
                onDone={leave}
              />
            ))}
        </FlowQuestion>
      </AnimatePresence>
    </FlowShell>
  );
}
