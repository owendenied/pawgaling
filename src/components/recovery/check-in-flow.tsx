"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { CaptureStep, type CheckMedia } from "@/components/check/capture-step";
import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { WaitingStep } from "@/components/check/waiting-step";
import { UrgencyBadge } from "@/components/design/urgency-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChoicePills } from "@/components/ui/choice-pills";
import type { CheckInResult } from "@/lib/types/recovery";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";

type Answers = Record<"trend" | "eating" | "energy" | "watch", string | null>;

/** Options for ChoicePills from [value, label] pairs. */
const choices = (...pairs: [string, string][]) =>
  pairs.map(([value, label]) => ({ value, label }));

const TREND = choices(
  ["better", "Better"],
  ["same", "About the same"],
  ["worse", "Worse"],
);
const EATING = choices(
  ["normal", "Normal"],
  ["less", "Less than usual"],
  ["not_eating", "Not eating"],
);
const ENERGY = choices(
  ["normal", "Normal"],
  ["lower", "Lower"],
  ["very_low", "Very low"],
);
const YES_NO = choices(["no", "No"], ["yes", "Yes"]);

function FollowUpResult({
  name,
  result,
  planUrgency,
}: {
  name: string;
  result: CheckInResult;
  planUrgency: Urgency;
}) {
  const raised =
    URGENCY_LEVELS.indexOf(result.urgency) <
    URGENCY_LEVELS.indexOf(planUrgency);
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="justify-items-start">
          <UrgencyBadge urgency={result.urgency} />
          {result.ai && (
            <CardTitle className="mt-2 text-xl">{result.ai.summary}</CardTitle>
          )}
        </CardHeader>
        {result.ai && (
          <CardContent className="flex flex-col gap-4">
            {raised && (
              <p className="font-extrabold">
                Pawgaling raised the urgency because {name} isn&apos;t
                improving.
              </p>
            )}
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {result.ai.observations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3 className="text-lg font-extrabold">
              {result.urgency === "monitor"
                ? "See a vet if:"
                : "Go to a vet now if:"}
            </h3>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {result.ai.watchFor.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </CardContent>
        )}
        <CardFooter>
          <ResultDisclaimer />
        </CardFooter>
      </Card>
      <Link href="/recovery" className={buttonVariants({ size: "lg" })}>
        Back to the recovery plan
      </Link>
    </div>
  );
}

/**
 * A recovery check-in: quick questions, one sign from the last result's
 * watch list, a new short clip, then the follow-up comparison. Mock mode
 * picks the recorded "better" or "worse" comparison from the answers.
 */
export function CheckInFlow({
  petState,
  watchSign,
  planUrgency,
  results,
}: {
  petState: PetStateInput;
  watchSign: string;
  planUrgency: Urgency;
  results: { better: CheckInResult; worse: CheckInResult };
}) {
  const name = petState.pet.name;
  const [step, setStep] = useState<"questions" | "clip" | "waiting" | "result">(
    "questions",
  );
  const [answers, setAnswers] = useState<Answers>({
    trend: null,
    eating: null,
    energy: null,
    watch: null,
  });
  const [media, setMedia] = useState<CheckMedia | null>(null);
  const done = useCallback(() => setStep("result"), []);
  const set = (key: keyof Answers) => (value: string) =>
    setAnswers((current) => ({ ...current, [key]: value }));
  const worse =
    answers.trend === "worse" ||
    answers.watch === "yes" ||
    answers.eating === "not_eating";

  if (step === "result") {
    return (
      <FollowUpResult
        name={name}
        result={worse ? results.worse : results.better}
        planUrgency={planUrgency}
      />
    );
  }
  if (step === "waiting") {
    return (
      <WaitingStep
        petState={petState}
        steps={[
          "Comparing with the earlier clips",
          "Reading your answers",
          "Writing up how it's going",
        ]}
        onDone={done}
      />
    );
  }
  if (step === "clip") {
    return (
      <section aria-labelledby="clip-heading" className="flex flex-col gap-4">
        <h2 id="clip-heading" className="text-2xl font-extrabold">
          A new short clip
        </h2>
        <CaptureStep
          media={media}
          onMedia={setMedia}
          onContinue={() => setStep("waiting")}
        />
      </section>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <ChoicePills
        legend={`Compared with the last check-in, is ${name}…`}
        name="trend"
        options={TREND}
        value={answers.trend}
        onChange={set("trend")}
      />
      <ChoicePills
        legend={`How is ${name} eating?`}
        name="eating"
        options={EATING}
        value={answers.eating}
        onChange={set("eating")}
      />
      <ChoicePills
        legend={`And ${name}'s energy?`}
        name="energy"
        options={ENERGY}
        value={answers.energy}
        onChange={set("energy")}
      />
      <ChoicePills
        legend={`Have you noticed this: “${watchSign}”?`}
        name="watch"
        options={YES_NO}
        value={answers.watch}
        onChange={set("watch")}
      />
      <Button
        size="lg"
        disabled={Object.values(answers).some((answer) => answer === null)}
        onClick={() => setStep("clip")}
      >
        Continue
      </Button>
    </div>
  );
}
