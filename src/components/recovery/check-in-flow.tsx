"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { saveCheck } from "@/app/(app)/check/actions";
import { saveCheckIn } from "@/app/(app)/recovery/actions";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { CaptureStep, type CheckMedia } from "@/components/check/capture-step";
import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import {
  UrgentStep,
  type UrgentAnswer,
  type UrgentQuestion,
} from "@/components/check/urgent-step";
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
import { mediaDuration } from "@/lib/media/duration";
import { uploadCheckMedia } from "@/lib/media/upload-media";
import type {
  CheckInAnswers,
  CheckInResult,
  RecoveryPlan,
} from "@/lib/types/recovery";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";

type Answers = { [K in keyof CheckInAnswers]: CheckInAnswers[K] | null };

const TREND = [
  { value: "better", label: "Better" },
  { value: "same", label: "About the same" },
  { value: "worse", label: "Worse" },
] as const;
const EATING = [
  { value: "normal", label: "Normal" },
  { value: "less", label: "Less than usual" },
  { value: "not_eating", label: "Not eating" },
] as const;
const ENERGY = [
  { value: "normal", label: "Normal" },
  { value: "lower", label: "Lower" },
  { value: "very_low", label: "Very low" },
] as const;
const YES_NO = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
] as const;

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
          <ResultDisclaimer disclaimer={result.disclaimer} />
        </CardFooter>
      </Card>
      <Link href="/recovery" className={buttonVariants({ size: "lg" })}>
        Back to the recovery plan
      </Link>
    </div>
  );
}

/**
 * A recovery check-in: urgent signs first, then how it's going, the
 * plan's signs to watch for, and an optional new clip or photo.
 *
 * - Any urgent sign is saved as an urgent symptom check and opens
 *   emergency mode at once; the scheduled check-in stays open.
 * - A signed-in owner's answers and file are saved to the open check-in.
 * - The demo saves nothing and shows the recorded "better" or "worse"
 *   comparison, picked from the answers.
 */
export function CheckInFlow({
  petState,
  plan,
  questions,
  checkInId,
  results,
}: {
  petState: PetStateInput;
  plan: Pick<RecoveryPlan, "urgency" | "watchFor" | "bodyRegion">;
  /** The urgent-sign questions for this pet's species. */
  questions: readonly UrgentQuestion[];
  /** The open check-in to answer; null in the demo, which saves nothing. */
  checkInId: string | null;
  /** The demo's recorded comparisons. */
  results: { better: CheckInResult; worse: CheckInResult };
}) {
  const router = useRouter();
  const { pet } = petState;
  const [step, setStep] = useState<
    "urgent" | "questions" | "clip" | "waiting" | "result" | "saved"
  >("urgent");
  const [urgent, setUrgent] = useState<UrgentAnswer>(null);
  const [answers, setAnswers] = useState<Answers>({
    trend: null,
    eating: null,
    energy: null,
    watchSeen: null,
  });
  const [notes, setNotes] = useState("");
  const [media, setMedia] = useState<CheckMedia | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const done = useCallback(() => setStep("result"), []);
  const set =
    <K extends keyof Answers>(key: K) =>
    (value: Answers[K]) =>
      setAnswers((current) => ({ ...current, [key]: value }));
  const emergency = (flags: readonly string[]) =>
    `/check/urgent?pet=${pet.id}&flags=${flags.join(",")}`;
  const worse =
    answers.trend === "worse" ||
    answers.watchSeen === true ||
    answers.eating === "not_eating";

  // Urgent signs don't wait for the rest of the check-in.
  async function reportUrgent(ticked: string[]) {
    setStep("waiting");
    if (!checkInId) {
      router.push(emergency(ticked));
      return;
    }
    const saved = await saveCheck({
      petId: pet.id,
      description: "",
      bodyRegion: plan.bodyRegion,
      personBitten: false,
      answers: Object.fromEntries(
        questions.map(({ code }) => [code, ticked.includes(code)]),
      ),
      media: [],
    }).catch(() => ({ error: "offline" }));
    router.push(
      "error" in saved ? emergency(ticked) : `/check/${saved.checkId}`,
    );
  }

  async function submit() {
    const { trend, eating, energy, watchSeen } = answers;
    if (!trend || !eating || !energy || watchSeen === null) return;
    setStep("waiting");
    if (!checkInId) return;
    try {
      const uploaded = media
        ? [
            {
              kind: media.kind,
              path: await uploadCheckMedia(media.blob),
              durationSeconds:
                media.kind === "photo" ? null : await mediaDuration(media.blob),
            },
          ]
        : [];
      const saved = await saveCheckIn({
        checkInId,
        answers: { trend, eating, energy, watchSeen },
        notes: notes.trim(),
        media: uploaded,
      });
      if ("error" in saved) {
        setProblem(saved.error);
        setStep("questions");
      } else if (saved.flags.length > 0) {
        router.push(emergency(saved.flags));
      } else {
        setStep("saved");
      }
    } catch {
      setProblem(
        "We couldn't save the check-in. Check your connection and try again.",
      );
      setStep("questions");
    }
  }

  if (step === "result") {
    return (
      <FollowUpResult
        name={pet.name}
        result={worse ? results.worse : results.better}
        planUrgency={plan.urgency}
      />
    );
  }
  if (step === "saved") {
    return (
      <div className="flex flex-col gap-6">
        <p className="text-lg">
          Check-in saved. Pagaling ka, {pet.name}! If {pet.name} seems worse, or
          you&apos;re worried, see a vet.
        </p>
        <Link
          href={`/recovery?pet=${pet.id}`}
          className={buttonVariants({ size: "lg" })}
        >
          Back to the recovery plan
        </Link>
      </div>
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
        // An owner's check-in moves on once it's saved, not on a timer.
        onDone={checkInId ? undefined : done}
      />
    );
  }
  if (step === "urgent") {
    return (
      <UrgentStep
        name={pet.name}
        questions={questions}
        value={urgent}
        onChange={setUrgent}
        onContinue={() =>
          Array.isArray(urgent)
            ? void reportUrgent(urgent)
            : setStep("questions")
        }
      />
    );
  }
  if (step === "clip") {
    return (
      <section aria-labelledby="clip-heading" className="flex flex-col gap-4">
        <h2 id="clip-heading" className="text-2xl font-extrabold">
          A new short clip or photo
        </h2>
        <CaptureStep
          media={media}
          onMedia={setMedia}
          onContinue={() => void submit()}
          skipLabel="Skip the clip"
        />
      </section>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {problem && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {problem}
        </p>
      )}
      <ChoicePills
        legend={`Compared with the last check-in, is ${pet.name}…`}
        name="trend"
        options={TREND}
        value={answers.trend}
        onChange={set("trend")}
      />
      <ChoicePills
        legend={`How is ${pet.name} eating?`}
        name="eating"
        options={EATING}
        value={answers.eating}
        onChange={set("eating")}
      />
      <ChoicePills
        legend={`And ${pet.name}'s energy?`}
        name="energy"
        options={ENERGY}
        value={answers.energy}
        onChange={set("energy")}
      />
      <div className="flex flex-col gap-2">
        <p className="font-extrabold">
          Since the last check-in, have you noticed any of these?
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {plan.watchFor.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ul>
        <ChoicePills
          legend="Any of these signs?"
          name="watch"
          options={YES_NO}
          value={
            answers.watchSeen === null ? null : answers.watchSeen ? "yes" : "no"
          }
          onChange={(value) => set("watchSeen")(value === "yes")}
        />
      </div>
      <label className="flex flex-col gap-2 font-extrabold">
        Anything else? (optional)
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          maxLength={1000}
          className="rounded-2xl border-2 border-input bg-card p-4 font-normal outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube"
        />
      </label>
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
