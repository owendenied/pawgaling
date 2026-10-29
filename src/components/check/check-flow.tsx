"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { saveCheck, type SaveCheckResult } from "@/app/(app)/check/actions";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { mediaDuration } from "@/lib/media/duration";
import { uploadCheckMedia } from "@/lib/media/upload-media";
import type { BodyRegion } from "@/lib/types/body-regions";
import type { NewCheck } from "@/lib/types/check";

import { CaptureStep, type CheckMedia } from "./capture-step";
import { DescribeStep, type Description } from "./describe-step";
import { WaitingStep } from "./waiting-step";
import { WhereStep } from "./where-step";

const STEPS = ["capture", "describe", "where", "waiting"] as const;
type Step = (typeof STEPS)[number];

const TITLES: Record<Step, string> = {
  capture: "Show what's wrong",
  describe: "What's going on?",
  where: "Where does it hurt?",
  waiting: "Checking…",
};

/**
 * The symptom check: capture, describe or voice, tap-to-point, then the
 * waiting state. A signed-in owner's media is uploaded and the check is
 * saved before it's analyzed; the demo ends on the pet's recorded check.
 */
export function CheckFlow({
  petState,
  saving,
  demoResultId,
}: {
  petState: PetStateInput;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** The recorded check the demo ends on. */
  demoResultId: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("capture");
  const [media, setMedia] = useState<CheckMedia | null>(null);
  const [description, setDescription] = useState<Description>({
    text: "",
    voiceNote: null,
    personBitten: null,
  });
  const [region, setRegion] = useState<BodyRegion | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const saved = useRef<Promise<SaveCheckResult> | null>(null);
  // The waiting step may report done more than once; leave only once.
  const finishing = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  // Move focus to each new step's heading, but not on first load.
  useEffect(() => {
    if (firstStep.current) firstStep.current = false;
    else heading.current?.focus();
  }, [step]);

  // Uploads the clip or photo and the voice note, then saves the check.
  async function save(): Promise<SaveCheckResult> {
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
      return await saveCheck({
        petId: petState.pet.id,
        description: description.text.trim(),
        bodyRegion: region,
        personBitten: description.personBitten ?? false,
        answers: {},
        media: uploaded,
      });
    } catch {
      return {
        error:
          "We couldn't upload the video or voice note. Check your connection and try again.",
      };
    }
  }

  function submit() {
    setProblem(null);
    if (saving) saved.current = save();
    setStep("waiting");
  }

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    if (!saved.current) {
      // The demo's bite answer travels in the URL; nothing is saved.
      const bitten = description.personBitten ? "?bitten=1" : "";
      router.push(`/check/${demoResultId}${bitten}`);
      return;
    }
    const result = await saved.current;
    saved.current = null;
    if ("error" in result) {
      finishing.current = false;
      setProblem(result.error);
      setStep("where");
      return;
    }
    router.push(`/check/${result.checkId}`);
  }, [demoResultId, description.personBitten, router]);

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
        {step === "waiting" ? `Checking ${petState.pet.name}…` : TITLES[step]}
      </h2>
      {problem && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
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
          onContinue={submit}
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
          onDone={finish}
        />
      )}
    </section>
  );
}
