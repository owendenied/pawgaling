"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Pet } from "@/lib/types/pet";

import { TriageProblem } from "./triage-problem";
import {
  followUpEndpoint,
  triageEndpoint,
  triageStepIndex,
  triageStepLabels,
  useTriage,
} from "./use-triage";
import { WaitingStep } from "./waiting-step";

/**
 * For a saved check that hasn't been looked at yet, e.g. when the owner
 * left the waiting screen or reached today's limit: runs triage on it
 * here, then shows the result in place.
 */
export function FinishCheck({
  checkId,
  pet,
  look,
  route = "triage",
  back,
  action = "Finish the check",
  message = "Your check is saved, but it hasn't been looked at yet.",
}: {
  checkId: string;
  pet: Pet;
  /** The waiting screen's line for the AI step, e.g. "Looking at the video". */
  look: string;
  /** Which streaming route to run: a check's triage or a check-in's comparison. */
  route?: "triage" | "follow-up";
  back?: { href: string; label: string };
  /** The button that starts it. */
  action?: string;
  /** What the screen says before it starts. */
  message?: string;
}) {
  const router = useRouter();
  const triage = useTriage(
    route === "follow-up" ? followUpEndpoint : triageEndpoint,
  );
  const [running, setRunning] = useState(false);

  async function finish() {
    setRunning(true);
    if (await triage.run(checkId)) router.refresh();
    else setRunning(false);
  }

  if (running) {
    return (
      <WaitingStep
        petState={{ pet }}
        steps={triageStepLabels(look)}
        current={triageStepIndex(triage.step)}
      />
    );
  }
  if (triage.problem) {
    return (
      <TriageProblem
        problem={triage.problem}
        name={pet.name}
        petId={pet.id}
        back={back}
        onRetry={() => void finish()}
      />
    );
  }
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="type-body">{message}</p>
      <Button size="lg" onClick={() => void finish()}>
        {action}
      </Button>
    </div>
  );
}
