"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { previewRedFlags, saveCheck } from "@/app/(app)/check/actions";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { mediaDuration } from "@/lib/media/duration";
import { uploadCheckMedia } from "@/lib/media/upload-media";
import type { BodyRegion } from "@/lib/types/body-regions";
import type { CheckAnswers, NewCheck } from "@/lib/types/check";

import { CaptureStep, type CheckMedia } from "./capture-step";
import { DescribeStep, type Description } from "./describe-step";
import {
  UrgentStep,
  type UrgentAnswer,
  type UrgentQuestion,
} from "./urgent-step";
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

/** Where the check goes once it's saved (or, in the demo, checked). */
type Outcome = { href: string; urgent: boolean } | { error: string };

/**
 * The symptom check: urgent signs first, then capture, describe or voice,
 * tap-to-point, and the waiting state. Any red-flag match goes straight
 * to emergency mode. A signed-in owner's media is uploaded and the check
 * saved; the demo saves nothing and ends on the pet's recorded check.
 */
export function CheckFlow({
  petState,
  questions,
  saving,
  demoResultId,
}: {
  petState: PetStateInput;
  /** The red-flag questions for this pet's species. */
  questions: readonly UrgentQuestion[];
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** The recorded check the demo ends on. */
  demoResultId: string | null;
}) {
  const router = useRouter();
  const { pet } = petState;
  const [step, setStep] = useState<Step>("urgent");
  const [urgent, setUrgent] = useState<UrgentAnswer>(null);
  const [media, setMedia] = useState<CheckMedia | null>(null);
  const [description, setDescription] = useState<Description>({
    text: "",
    voiceNote: null,
    personBitten: null,
  });
  const [region, setRegion] = useState<BodyRegion | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const outcome = useRef<Promise<Outcome> | null>(null);
  const submittedFrom = useRef<Step>("where");
  // Where an urgent check goes if it can't be saved.
  const emergencyFallback = useRef<string | null>(null);
  // The waiting step may report done more than once; leave only once.
  const leaving = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  // Move focus to each new step's heading, but not on first load.
  useEffect(() => {
    if (firstStep.current) firstStep.current = false;
    else heading.current?.focus();
  }, [step]);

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
        : { href: `/check/${saved.checkId}`, urgent: saved.urgent };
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
      ? { href: urgentHref(flags), urgent: true }
      : {
          href: `/check/${demoResultId}${bitten && `?${bitten}`}`,
          urgent: false,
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

  function submit(from: Step) {
    submittedFrom.current = from;
    emergencyFallback.current = ticked.length > 0 ? urgentHref(ticked) : null;
    setProblem(null);
    setStep("waiting");
    const pending = saving ? save() : preview();
    outcome.current = pending;
    // An emergency doesn't wait for the waiting screen to finish.
    void pending.then((result) => {
      if (!("error" in result) && result.urgent) void leave();
    });
  }

  return (
    <section aria-labelledby="check-step" className="flex flex-col gap-4">
      <p className="text-sm font-extrabold text-muted-foreground">
        Step {STEPS.indexOf(step) + 1} of {STEPS.length}
      </p>
      <h2
        id="check-step"
        ref={heading}
        tabIndex={-1}
        className="text-2xl font-extrabold outline-none"
      >
        {step === "waiting" ? `Checking ${pet.name}…` : TITLES[step]}
      </h2>
      {problem && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
      )}
      {step === "urgent" && (
        <UrgentStep
          name={pet.name}
          questions={questions}
          value={urgent}
          onChange={setUrgent}
          onContinue={() =>
            ticked.length > 0 ? submit("urgent") : setStep("capture")
          }
        />
      )}
      {step === "capture" && (
        <CaptureStep
          media={media}
          onMedia={setMedia}
          onContinue={() => setStep("describe")}
        />
      )}
      {step === "describe" && (
        <DescribeStep
          value={description}
          onChange={(changes) =>
            setDescription((current) => ({ ...current, ...changes }))
          }
          onBack={() => setStep("capture")}
          onContinue={() => setStep("where")}
        />
      )}
      {step === "where" && (
        <WhereStep
          petState={petState}
          region={region}
          onRegion={setRegion}
          onBack={() => setStep("describe")}
          onContinue={() => submit("where")}
        />
      )}
      {step === "waiting" && (
        <WaitingStep
          petState={petState}
          steps={[
            "Checking for urgent signs",
            media ? `Looking at the ${media.kind}` : "Reading your description",
            "Reading what you told us",
            "Writing up what we found",
          ]}
          onDone={leave}
        />
      )}
    </section>
  );
}
