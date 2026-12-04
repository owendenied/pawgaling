"use client";

import { Check, HeartPulse, Mic, Plus, Siren, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";

import {
  askAboutPet,
  markForVet,
  type AskProblem,
} from "@/app/(app)/ask/actions";
import { ResultDisclaimer } from "@/components/check/result-disclaimer";
import { useLambing } from "@/components/lambing/look-context";
import { PANEL_SECTION } from "@/components/lambing/panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { CHIP, CHIP_IDLE, CHIP_INTERACTIVE } from "@/components/ui/chip";
import { FIELD_HINT, FIELD_LABEL, TEXTAREA } from "@/components/ui/field";
import { queueCheckDescription } from "@/lib/ask/prefill";
import { uploadCheckMedia } from "@/lib/media/upload-media";
import { useVoiceRecorder } from "@/lib/media/use-voice-recorder";
import { MEDICINE_REPLY } from "@/lib/safety/answer-filter";
import {
  QUESTION_MAX_LENGTH,
  type PetAnswer,
  type PetQuestion,
} from "@/lib/types/ask";
import { cn } from "@/lib/utils";

/** One question in the conversation, with emergency mode's link if any. */
export interface AskItem {
  question: PetQuestion;
  emergencyHref: string | null;
}

const PROBLEMS: Record<AskProblem, string> = {
  invalid: "We couldn't read that question. Try typing it again.",
  busy: "Pawgaling is busy right now. Try again in a moment.",
  timeout: "That took too long to answer. Try again.",
  limit: "You've asked a lot of questions today. Try again tomorrow.",
  error: "We couldn't answer that. Try asking it another way.",
  demo: "In the demo, Pawgaling answers the suggested questions above. Typed questions get answers when you sign up.",
  unheard:
    "We couldn't make out the voice message. Try again somewhere quieter, or type the question.",
  consent:
    "Pawgaling's consent now covers questions. Agree to it first, then ask again.",
};

/** Problems where a question got no answer at all. */
const NO_ANSWER = new Set<AskProblem>([
  "busy",
  "timeout",
  "limit",
  "error",
  "unheard",
]);

/** A spoken question is short: half a minute is plenty, and stays small. */
const VOICE_QUESTION_MS = 30_000;

/** Someone was bitten: an Animal Bite Treatment Center, not only the vet. */
function BiteNote({ name }: { name: string }) {
  return (
    <div
      role="note"
      className="flex gap-3 rounded-2xl border-2 border-ink bg-snow p-4"
    >
      <HeartPulse aria-hidden className="mt-0.5 size-5 shrink-0" />
      <p className="type-body">
        <span className="font-extrabold">If someone was bitten,</span> they
        should go to an Animal Bite Treatment Center today, and {name} should
        see a vet too.
      </p>
    </div>
  );
}

/**
 * Still and plain, like emergency mode: the rule's message or the signs,
 * and the one action. The conversation ends here.
 */
function EmergencyAnswer({
  answer,
  href,
}: {
  answer: Extract<PetAnswer, { kind: "emergency" }>;
  href: string | null;
}) {
  const reasons = [
    ...answer.redFlagMatches.map((match) => match.message),
    ...(answer.signs.length > 0
      ? [`Signs you described: ${answer.signs.join(", ")}.`]
      : []),
  ];
  return (
    <div className="flex flex-col gap-3">
      {reasons.map((reason) => (
        <div
          key={reason}
          className="flex gap-3 rounded-2xl border-2 border-gumamela bg-gumamela-tint p-4 text-ink"
        >
          <Siren aria-hidden className="mt-0.5 size-5 shrink-0" />
          <p>{reason}</p>
        </div>
      ))}
      {href && (
        <Link
          href={href}
          className={buttonVariants({
            variant: "emergency",
            className: "w-full",
          })}
        >
          Go to a vet now
        </Link>
      )}
    </div>
  );
}

function VetQuestionButton({
  forVet,
  pending,
  onToggle,
}: {
  forVet: boolean;
  pending: boolean;
  onToggle: () => void;
}) {
  // A toggle with one name: pressed shows the tick on calamansi ("done").
  return (
    <Button
      type="button"
      size="sm"
      variant={forVet ? "success" : "secondary"}
      aria-pressed={forVet}
      disabled={pending}
      onClick={onToggle}
    >
      {forVet ? <Check aria-hidden /> : <Plus aria-hidden />}
      Add to vet questions
    </Button>
  );
}

/**
 * "Ask about {name}": a turn-based conversation about one pet on a check's
 * result or a recovery plan, in the calm results mood with no sound. Each
 * question is one server action: the rules, at most one AI call, then the
 * safety finalize step. The pet never answers; answers are in the app's
 * neutral voice, with the disclaimer built into the panel.
 *
 * An emergency answer goes straight to emergency mode and closes the
 * conversation. A medicine question gets the app's own reply. "Add to vet
 * questions" puts the owner's question, in their words, on the vet
 * summary; "Start a symptom check" takes it into a new check.
 */
export function AskPanel({
  petId,
  name,
  place,
  initial,
  suggestions,
  saving,
  consentFirst = null,
}: {
  petId: string;
  name: string;
  place: { checkId: string } | { planId: string };
  /** The conversation so far, oldest first; empty in the demo. */
  initial: readonly AskItem[];
  /** Questions to tap: the demo's recorded ones, or a few to start with. */
  suggestions: readonly string[];
  /** True for a signed-in owner; false in the demo, which saves nothing. */
  saving: boolean;
  /**
   * The consent screen, when the owner agreed to a version from before
   * questions went to Gemini: they agree again before asking.
   */
  consentFirst?: string | null;
}) {
  const router = useRouter();
  const id = useId();
  const [items, setItems] = useState<AskItem[]>([...initial]);
  const [text, setText] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [problem, setProblem] = useState<AskProblem | null>(null);
  const [vetPending, setVetPending] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // The new look asks on the panel itself: no card, a short line, and the
  // question on one row with its button.
  const lambing = useLambing() !== null;
  const closed = items.some(
    (item) => item.question.answer.kind === "emergency",
  );
  // The disclaimer goes with the AI's answers: with none yet (or only the
  // rules' replies), a result card above already carries it.
  const fromAi = items.some((item) => item.question.answer.kind === "answer");
  // A suggestion goes once it's been asked.
  const asked = new Set(items.map((item) => item.question.question));
  const open = suggestions.filter((suggestion) => !asked.has(suggestion));

  function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || pending) return;
    send(trimmed, null);
  }

  // One question: typed, or a recording that goes straight to the owner's
  // folder in storage and is read (then deleted) on the server.
  function send(question: string | null, audio: Blob | null) {
    setProblem(null);
    setAsking(question ?? "Your voice message");
    startTransition(async () => {
      let asked: { question: string } | { voicePath: string };
      if (question !== null) {
        asked = { question };
      } else {
        try {
          asked = { voicePath: await uploadCheckMedia(audio!) };
        } catch {
          setAsking(null);
          setProblem("error");
          return;
        }
      }
      const result = await askAboutPet({ petId, place, asked });
      setAsking(null);
      if (!result.ok) {
        setProblem(result.problem);
        return;
      }
      setText("");
      setItems((current) => [
        ...current,
        { question: result.question, emergencyHref: result.emergencyHref },
      ]);
      // A sign that needs a vet now: emergency mode, like a ticked sign.
      if (result.emergencyHref) router.push(result.emergencyHref);
    });
  }

  // After send, which it calls when a recording stops.
  const voice = useVoiceRecorder(VOICE_QUESTION_MS, (audio) => {
    if (audio.size > 0) send(null, audio);
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(text);
  }

  function toggleVet(item: PetQuestion) {
    const forVet = !item.forVet;
    const update = (value: boolean) =>
      setItems((current) =>
        current.map((entry) =>
          entry.question.id === item.id
            ? { ...entry, question: { ...entry.question, forVet: value } }
            : entry,
        ),
      );
    // Answer on press; put it back if the save fails.
    update(forVet);
    if (!saving) return;
    setVetPending(item.id);
    void markForVet({ questionId: item.id, forVet }).then((outcome) => {
      setVetPending(null);
      if ("error" in outcome) update(!forVet);
    });
  }

  function startCheck(question: string) {
    queueCheckDescription(petId, question);
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(!lambing && "surface p-5 md:p-6")}
    >
      <h2
        id={`${id}-title`}
        className={lambing ? PANEL_SECTION : "type-section text-ink"}
      >
        Ask about {name}
      </h2>
      {lambing ? (
        <p className="mt-1.5 text-[14px] font-bold text-paper-muted">
          Answers come from what Pawgaling knows about {name}; a vet can tell
          you more.
        </p>
      ) : (
        <p className="mt-1 type-body text-muted">
          Questions about this {"checkId" in place ? "check" : "plan"} or {name}
          &apos;s records. Answers come from what Pawgaling knows about {name};
          a vet can tell you more.
        </p>
      )}

      {items.length > 0 && (
        <ol className="mt-5 flex flex-col divide-y divide-line">
          {items.map(({ question: item, emergencyHref }) => (
            <li key={item.id} className="flex flex-col gap-3 py-4 first:pt-0">
              <p className="type-body font-extrabold text-ink">
                <span className="sr-only">You asked: </span>“{item.question}”
              </p>
              {item.answer.kind === "emergency" ? (
                <EmergencyAnswer answer={item.answer} href={emergencyHref} />
              ) : (
                <>
                  <p className="type-body">
                    {item.answer.kind === "medicine"
                      ? MEDICINE_REPLY
                      : item.answer.text}
                  </p>
                  {item.answer.kind === "answer" && (
                    <div className="rounded-2xl bg-cloud p-4">
                      <p className="font-extrabold text-ink">See a vet if:</p>
                      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 type-body marker:text-muted">
                        {item.answer.watchFor.map((sign) => (
                          <li key={sign}>{sign}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {item.answer.bite && <BiteNote name={name} />}
                  <div className="flex flex-wrap items-center gap-3">
                    <VetQuestionButton
                      forVet={item.forVet}
                      pending={vetPending === item.id}
                      onToggle={() => toggleVet(item)}
                    />
                    {item.answer.kind === "answer" &&
                      item.answer.suggestCheck && (
                        <Link
                          href={`/check?pet=${petId}`}
                          onClick={() => startCheck(item.question)}
                          className={buttonVariants({
                            variant: "secondary",
                            size: "sm",
                          })}
                        >
                          Start a symptom check
                        </Link>
                      )}
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      <div aria-live="polite" className="empty:hidden">
        {asking && (
          <div className="mt-5 flex flex-col gap-2">
            <p className="type-body font-extrabold text-ink">“{asking}”</p>
            <p className="type-body text-muted">Writing an answer…</p>
          </div>
        )}
        {problem && (
          <p className="mt-4 type-body text-ink">
            {PROBLEMS[problem]}
            {/* Like every screen where an answer didn't come: the owner
                may have described an emergency the rules didn't catch. */}
            {NO_ANSWER.has(problem) &&
              ` If ${name} seems in danger, go to a vet now.`}
          </p>
        )}
      </div>

      {closed ? (
        <p className="mt-5 type-body">
          This conversation stopped because of a sign that needs a vet now.
        </p>
      ) : consentFirst ? (
        <div className="mt-5 flex flex-col items-start gap-3">
          <p className="type-body">
            Questions go to Google&apos;s Gemini API with {name}&apos;s checks
            and records, so Pawgaling&apos;s consent has a new line about them.
            Read it and agree to ask.
          </p>
          <Link
            href={consentFirst}
            className={buttonVariants({ variant: "secondary" })}
          >
            Read and agree
          </Link>
        </div>
      ) : (
        <>
          {open.length > 0 && (
            <div
              className={cn("flex flex-wrap gap-2", lambing ? "mt-3" : "mt-5")}
            >
              {open.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={pending}
                  onClick={() => ask(suggestion)}
                  className={cn(
                    CHIP,
                    CHIP_IDLE,
                    CHIP_INTERACTIVE,
                    "h-auto min-h-10 py-2 whitespace-normal",
                  )}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className={lambing ? "mt-3" : "mt-5"}>
            <label
              htmlFor={`${id}-question`}
              className={lambing ? "sr-only" : FIELD_LABEL}
            >
              Your question
            </label>
            {lambing ? (
              <div className="flex items-end gap-2">
                <textarea
                  id={`${id}-question`}
                  aria-describedby={`${id}-hint`}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={1}
                  maxLength={QUESTION_MAX_LENGTH}
                  placeholder="English, Filipino or Taglish"
                  className={cn(
                    TEXTAREA,
                    "field-sizing-content min-h-[54px] flex-1 resize-none py-[14px]",
                  )}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={pending || voice.recording || text.trim() === ""}
                  className="h-[54px] px-5"
                >
                  Ask
                </Button>
              </div>
            ) : (
              <textarea
                id={`${id}-question`}
                aria-describedby={`${id}-hint`}
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={2}
                maxLength={QUESTION_MAX_LENGTH}
                placeholder={`Hal. Pwede na ba maglakad si ${name}?`}
                className={cn(TEXTAREA, "min-h-24")}
              />
            )}
            <span
              id={`${id}-hint`}
              className={
                lambing
                  ? "mt-2 block text-[13px] font-bold text-paper-muted"
                  : FIELD_HINT
              }
            >
              {lambing
                ? "For anything urgent, go to a vet now."
                : "English, Filipino or Taglish. For anything urgent, go to a vet now."}
            </span>
            <div
              className={cn(
                "flex flex-wrap items-center gap-3 empty:hidden",
                lambing ? "mt-2" : "mt-4",
              )}
            >
              {!lambing && (
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={pending || voice.recording || text.trim() === ""}
                >
                  Ask
                </Button>
              )}
              {/* Owners can say it instead; the demo never calls the AI,
                  so it can't listen. Typing always stays. */}
              {saving &&
                (voice.recording ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={voice.stop}
                  >
                    <Square aria-hidden /> Stop and send
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => void voice.start()}
                  >
                    <Mic aria-hidden /> Say it instead
                  </Button>
                ))}
            </div>
            <p aria-live="polite" className="mt-2 type-caption text-muted">
              {voice.recording
                ? "Listening… up to half a minute."
                : voice.micProblem
                  ? "The microphone isn't available here. Please type instead."
                  : null}
            </p>
          </form>
        </>
      )}

      {(fromAi || !saving) && (
        <div
          className={cn(
            "flex flex-col gap-2",
            lambing ? "mt-3" : "mt-5 border-t-2 border-line pt-4",
          )}
        >
          {fromAi && <ResultDisclaimer />}
          {!saving && (
            <p className="type-caption text-muted">
              In the demo, questions aren&apos;t saved.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
