"use client";

import {
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  CircleAlert,
  Minus,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { saveCheck } from "@/app/(app)/check/actions";
import { saveCheckIn } from "@/app/(app)/recovery/actions";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { CaptureStep, type CheckMedia } from "@/components/check/capture-step";
import { TriageProblem } from "@/components/check/triage-problem";
import { useLambing } from "@/components/lambing/look-context";
import {
  UrgentStep,
  type UrgentAnswer,
  type UrgentQuestion,
} from "@/components/check/urgent-step";
import {
  followUpEndpoint,
  triageStepIndex,
  triageStepLabels,
  useTriage,
} from "@/components/check/use-triage";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Page } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { FIELD_LABEL, TEXTAREA } from "@/components/ui/field";
import { OptionCard, OptionList } from "@/components/ui/option-card";
import { mediaDuration } from "@/lib/media/duration";
import { uploadCheckMedia } from "@/lib/media/upload-media";
import { cn } from "@/lib/utils";
import type {
  CheckInAnswers,
  CheckInResult,
  RecoveryPlan,
} from "@/lib/types/recovery";

import { CheckInWaiting } from "./check-in-waiting";
import { FollowUpResult } from "./follow-up-result";

type Answers = { [K in keyof CheckInAnswers]: CheckInAnswers[K] | null };

// Each trend carries a direction, so the three read at a glance; the
// words still say it (never colour or icon alone).
const TREND = [
  {
    value: "better",
    label: "Better",
    icon: ArrowUpRight,
    tone: "bg-calamansi-tint text-calamansi-ink",
  },
  {
    value: "same",
    label: "About the same",
    icon: Minus,
    tone: "bg-cloud text-ink-soft",
  },
  {
    value: "worse",
    label: "Worse",
    icon: ArrowDownRight,
    tone: "bg-papaya-tint text-papaya-ink",
  },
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

// The question steps, in order; the progress bar counts these.
const STEPS = ["urgent", "trend", "eating", "energy", "watch", "clip"] as const;
type Step = (typeof STEPS)[number] | "waiting" | "result";

/**
 * A recovery check-in in the flow shell, one question per screen: urgent
 * signs first, then how it's going, eating, energy, the plan's signs to
 * watch for, and an optional new clip or photo; then the loading screen.
 *
 * - Any urgent sign is saved as an urgent symptom check and opens
 *   emergency mode at once, outside the flow; the scheduled check-in
 *   stays open.
 * - A signed-in owner's answers and file are saved to the open check-in,
 *   then the follow-up comparison runs while the loading screen follows
 *   it, and the check-in's page shows the result.
 * - The demo saves nothing and shows the recorded "better" or "worse"
 *   comparison, picked from the answers, as a results screen.
 */
export function CheckInFlow({
  petState,
  plan,
  questions,
  checkInId,
  label,
  results,
  consentFirst = null,
  lastTime = null,
}: {
  petState: PetStateInput;
  plan: Pick<RecoveryPlan, "urgency" | "watchFor" | "bodyRegion" | "title">;
  /** Which check-in this is, such as "Day 4 check-in". */
  label: string;
  /** The urgent-sign questions for this pet's species. */
  questions: readonly UrgentQuestion[];
  /** The open check-in to answer; null in the demo, which saves nothing. */
  checkInId: string | null;
  /** The demo's recorded comparisons. */
  results: { better: CheckInResult; worse: CheckInResult };
  /**
   * Where to agree to the current consent before the check-in's
   * questions, when the owner's consent is from an older version. Asked
   * after the urgent signs, so an emergency is never held up by it.
   */
  consentFirst?: string | null;
  /** The new look: last time, shown with "Compared with the last check-in". */
  lastTime?: LastTime | null;
}) {
  const router = useRouter();
  const { pet } = petState;
  const [step, setStep] = useState<Step>("urgent");
  const lambing = useLambing() !== null;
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
  // Once saved, a retry only reruns the comparison.
  const [saved, setSaved] = useState(false);
  const followUp = useTriage(followUpEndpoint);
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
  const recoveryHref = `/recovery?pet=${pet.id}`;

  // Urgent signs don't wait for the rest of the check-in.
  // An urgent sign was ticked: while emergency mode loads, the screen is
  // still and plain, never the cheerful comparison.
  const [urgentSent, setUrgentSent] = useState(false);

  async function reportUrgent(ticked: string[]) {
    setUrgentSent(true);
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

  async function compare(id: string) {
    if (await followUp.run(id)) router.push(`/recovery/check-in/${id}`);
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
      const result = await saveCheckIn({
        checkInId,
        answers: { trend, eating, energy, watchSeen },
        notes: notes.trim(),
        media: uploaded,
      });
      if ("error" in result) {
        setProblem(result.error);
        setStep("watch");
      } else if (result.flags.length > 0) {
        router.push(emergency(result.flags));
      } else {
        setSaved(true);
        void compare(checkInId);
      }
    } catch {
      setProblem(
        "We couldn't save the check-in. Check your connection and try again.",
      );
      setStep("watch");
    }
  }

  // The demo's result is a results screen, outside the flow.
  if (step === "result") {
    return (
      <Page mood="results" title={`${pet.name}'s check-in`}>
        <FollowUpResult
          name={pet.name}
          petId={pet.id}
          result={worse ? results.worse : results.better}
          before={plan.urgency}
        />
      </Page>
    );
  }

  const index = STEPS.indexOf(step as (typeof STEPS)[number]);
  const position = index === -1 ? STEPS.length : index;
  const back = () => setStep(STEPS[Math.max(position - 1, 0)]);
  const next = () => setStep(STEPS[position + 1]);
  const touched =
    urgent !== null || Object.values(answers).some((item) => item !== null);

  // Back is the arrow in the header, so the bar keeps one main button.
  const footer = (ready: boolean, form?: string) => (
    <>
      <Button
        size="lg"
        type={form ? "submit" : "button"}
        form={form}
        disabled={!ready}
        onClick={form ? undefined : next}
      >
        Continue
      </Button>
    </>
  );

  // One pick-one question as option cards.
  const choose = <K extends "trend" | "eating" | "energy">(
    key: K,
    title: string,
    options: readonly {
      value: NonNullable<Answers[K]>;
      label: string;
      icon?: typeof Minus;
      tone?: string;
    }[],
  ) => (
    <FlowQuestion stepKey={key} title={title}>
      {lambing && key === "trend" && lastTime && (
        <LastTimeCard lastTime={lastTime} />
      )}
      <OptionList legend={title} hideLegend>
        {options.map((option) => (
          <OptionCard
            key={option.value}
            type="radio"
            name={key}
            value={option.value}
            checked={answers[key] === option.value}
            onChange={() => set(key)(option.value)}
            label={option.label}
            // The new look sets a pictured answer in Fredoka.
            labelClassName={
              lambing && option.icon
                ? "font-heading text-[19px] font-semibold"
                : undefined
            }
            media={
              option.icon && (
                <span
                  className={cn(
                    "flex items-center justify-center",
                    lambing ? "size-11 rounded-[14px]" : "size-9 rounded-xl",
                    lambing && option.value === "same"
                      ? // The new look gives "same" a colour of its own.
                        "bg-mango-tint text-mango-ink"
                      : option.tone,
                  )}
                >
                  <AnswerIcon icon={option.icon} straight={lambing} />
                </span>
              )
            }
          />
        ))}
      </OptionList>
    </FlowQuestion>
  );

  let body;
  let bar = null;
  if (step === "waiting" && urgentSent) {
    body = (
      <FlowQuestion stepKey="urgent-sent" title="One moment">
        <p role="status" className="type-body">
          Getting the next steps ready…
        </p>
      </FlowQuestion>
    );
  } else if (step === "waiting" && checkInId) {
    body =
      saved && followUp.problem ? (
        <TriageProblem
          problem={followUp.problem}
          name={pet.name}
          petId={pet.id}
          onRetry={() => void compare(checkInId)}
          back={{ href: recoveryHref, label: "Back to the recovery plan" }}
        />
      ) : (
        <CheckInWaiting
          petState={petState}
          steps={[
            "Saving your check-in",
            ...triageStepLabels("Comparing with the first clip"),
          ]}
          current={saved ? 1 + triageStepIndex(followUp.step) : 0}
        />
      );
  } else if (step === "waiting") {
    body = (
      <CheckInWaiting
        petState={petState}
        steps={[
          "Comparing with the earlier clips",
          "Reading your answers",
          "Writing up how it's going",
        ]}
        onDone={done}
      />
    );
  } else if (step === "urgent") {
    body = (
      <FlowQuestion
        stepKey="urgent"
        title="Any urgent signs?"
        description={`${label} · ${plan.title}`}
      >
        <UrgentStep
          name={pet.name}
          questions={questions}
          value={urgent}
          onChange={setUrgent}
          formId="urgent-signs"
          onContinue={() =>
            Array.isArray(urgent)
              ? void reportUrgent(urgent)
              : consentFirst
                ? router.push(consentFirst)
                : next()
          }
        />
      </FlowQuestion>
    );
    bar = footer(urgent !== null, "urgent-signs");
  } else if (step === "trend") {
    body = choose(
      "trend",
      `Compared with the last check-in, is ${pet.name}…`,
      TREND,
    );
    bar = footer(answers.trend !== null);
  } else if (step === "eating") {
    body = choose("eating", `How is ${pet.name} eating?`, EATING);
    bar = footer(answers.eating !== null);
  } else if (step === "energy") {
    body = choose("energy", `And ${pet.name}'s energy?`, ENERGY);
    bar = footer(answers.energy !== null);
  } else if (step === "watch") {
    body = (
      <FlowQuestion
        stepKey="watch"
        title="Since the last check-in, have you noticed any of these?"
      >
        {problem && (
          <p role="alert" className="flex gap-2 type-body">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {problem}
          </p>
        )}
        <ul className="flex list-disc flex-col gap-1.5 surface py-4 pr-5 pl-10 type-body marker:text-muted">
          {plan.watchFor.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ul>
        <OptionList legend="Any of these signs?" hideLegend>
          {YES_NO.map((option) => (
            <OptionCard
              key={option.value}
              type="radio"
              name="watch"
              value={option.value}
              checked={
                answers.watchSeen !== null &&
                answers.watchSeen === (option.value === "yes")
              }
              onChange={() => set("watchSeen")(option.value === "yes")}
              label={option.label}
            />
          ))}
        </OptionList>
        <label className="block">
          <span className={FIELD_LABEL}>Anything else? (optional)</span>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            maxLength={1000}
            className={TEXTAREA}
          />
        </label>
      </FlowQuestion>
    );
    bar = footer(answers.watchSeen !== null);
  } else {
    body = (
      <FlowQuestion stepKey="clip" title="A new short clip or photo">
        <CaptureStep
          media={media}
          onMedia={setMedia}
          onContinue={() => void submit()}
          actions={false}
        />
      </FlowQuestion>
    );
    // Skipping is fine, so it's a quiet button beside the main one.
    bar = (
      <>
        <Button variant="ghost" size="lg" onClick={() => void submit()}>
          Skip
        </Button>
        <Button size="lg" disabled={!media} onClick={() => void submit()}>
          Continue
        </Button>
      </>
    );
  }

  return (
    <FlowShell
      petId={pet.id}
      closeHref={recoveryHref}
      closeLabel="Close the check-in"
      confirmClose={
        touched && step !== "waiting"
          ? {
              title: "Leave the check-in?",
              description: "Your answers so far won't be saved.",
            }
          : undefined
      }
      progress={{
        value: position,
        max: STEPS.length,
        label: "Check-in progress",
      }}
      aside={
        <span className="block max-w-28 truncate font-heading text-[17px] font-semibold text-ink md:max-w-48">
          {pet.name}
        </span>
      }
      onBack={position > 0 && step !== "waiting" ? back : undefined}
      footer={bar}
    >
      <AnimatePresence mode="wait" initial={false}>
        <div key={step} className="flex flex-col">
          {body}
        </div>
      </AnimatePresence>
    </FlowShell>
  );
}

/** The last finished check-in (or the first check), for the new look. */
export interface LastTime {
  /** "Last check-in · Day 2", or "The first check · Day 1". */
  title: string;
  trend: "better" | "same" | "worse" | null;
  /** What the comparison (or the check) saw, if it ran. */
  line: string | null;
  video: string | null;
  photo: string | null;
}

const TREND_WORDS = {
  better: "Better",
  same: "About the same",
  worse: "Worse",
} as const;

/**
 * Last time, on paper above the trend question: its clip (or photo), its
 * day, and how it went, so "compared with" has something to compare.
 */
function LastTimeCard({ lastTime }: { lastTime: LastTime }) {
  const line = [
    lastTime.trend && TREND_WORDS[lastTime.trend],
    lastTime.line,
  ].filter(Boolean);
  const thumb = "h-14 w-[84px] shrink-0 rounded-xl bg-ink object-cover";
  return (
    <div className="-mt-1.5 flex items-center gap-3 rounded-[18px] bg-paper p-2.5">
      {lastTime.video ? (
        <video
          aria-hidden
          src={`${lastTime.video}#t=0.5`}
          muted
          playsInline
          preload="metadata"
          className={thumb}
        />
      ) : lastTime.photo ? (
        // A signed or demo URL; next/image can't optimize either.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lastTime.photo} alt="" className={thumb} />
      ) : null}
      <div className="min-w-0">
        <p className="text-[14.5px] font-extrabold text-ink">
          {lastTime.title}
        </p>
        {line.length > 0 && (
          <p className="truncate text-[13px] font-bold text-muted">
            {line.join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * A pictured answer's icon. The new look's trend arrows point straight
 * up and down, as on the plan and the result.
 */
function AnswerIcon({
  icon,
  straight,
}: {
  icon: typeof Minus;
  straight: boolean;
}) {
  const Icon = !straight
    ? icon
    : icon === ArrowUpRight
      ? ArrowUp
      : icon === ArrowDownRight
        ? ArrowDown
        : icon;
  return <Icon className="size-5" strokeWidth={2.6} />;
}
