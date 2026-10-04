"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import type { BodyRegion } from "@/lib/types/body-regions";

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
 * waiting state. In mock mode it ends on the pet's recorded check.
 */
export function CheckFlow({
  petState,
  mockResultId,
}: {
  petState: PetStateInput;
  mockResultId: string;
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
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  // Move focus to each new step's heading, but not on first load.
  useEffect(() => {
    if (firstStep.current) firstStep.current = false;
    else heading.current?.focus();
  }, [step]);

  const finish = useCallback(() => {
    // Until results are saved, the bite answer travels in the URL.
    const bitten = description.personBitten ? "?bitten=1" : "";
    router.push(`/check/${mockResultId}${bitten}`);
  }, [description.personBitten, mockResultId, router]);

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
          onContinue={() => setStep("waiting")}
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
