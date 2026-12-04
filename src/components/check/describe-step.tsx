"use client";

import { CircleAlert, Mic, Square, X } from "lucide-react";
import { useRef, useState } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { VoicePlayer } from "@/components/lambing/voice-player";
import { Button } from "@/components/ui/button";
import { FIELD_HINT, FIELD_LABEL, TEXTAREA } from "@/components/ui/field";
import { OptionCard } from "@/components/ui/option-card";
import { useObjectUrl } from "@/lib/media/use-object-url";
import { cn } from "@/lib/utils";

import { VoiceLevels } from "./voice-levels";

export interface Description {
  text: string;
  voiceNote: Blob | null;
  personBitten: boolean | null;
}

const MAX_VOICE_NOTE_MS = 60_000;
const BITE_OPTIONS = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
] as const;
// The new look asks it the usual way round.
const LAMBING_BITE_OPTIONS = [BITE_OPTIONS[1], BITE_OPTIONS[0]] as const;

// The new look's text area: flat white with a ring that turns ube and
// glows on focus. The ring stays the `input` token, so the field can be
// seen without colour.
const LAMBING_TEXTAREA =
  "block min-h-[120px] w-full resize-y rounded-2xl bg-snow px-4 py-3.5 text-[16px] leading-normal font-bold text-ink shadow-[inset_0_0_0_2px_var(--color-input)] outline-hidden transition-shadow duration-150 placeholder:font-semibold placeholder:text-muted focus:shadow-[inset_0_0_0_2px_var(--color-ube),0_0_0_4px_var(--color-ube-tint)]";

/** Words or a voice note, and an answer to the bite question. */
export function describeReady(value: Description): boolean {
  return (
    (value.text.trim() !== "" || value.voiceNote !== null) &&
    value.personBitten !== null
  );
}

/**
 * The owner's own words, typed or as a voice note, and whether anyone was
 * bitten. The flow footer holds Back and Continue (see `describeReady`).
 */
export function DescribeStep({
  value,
  onChange,
}: {
  value: Description;
  onChange: (changes: Partial<Description>) => void;
}) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  // The open microphone and when it started, for the live meter.
  const [live, setLive] = useState<{
    stream: MediaStream;
    startedAt: number;
  } | null>(null);
  const [micProblem, setMicProblem] = useState(false);
  // How long the last note ran: a fresh recording often has no length
  // in its file until it has played.
  const [noteSeconds, setNoteSeconds] = useState<number | undefined>();
  const voiceUrl = useObjectUrl(value.voiceNote);
  const lambing = useLambing() !== null;

  async function startRecording() {
    setMicProblem(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        setNoteSeconds((Date.now() - startedAt) / 1000);
        stream.getTracks().forEach((track) => track.stop());
        onChange({ voiceNote: new Blob(chunks, { type: next.mimeType }) });
        setRecording(false);
        setLive(null);
      };
      next.start();
      recorder.current = next;
      setLive({ stream, startedAt });
      setRecording(true);
      window.setTimeout(() => {
        if (next.state === "recording") next.stop();
      }, MAX_VOICE_NOTE_MS);
    } catch {
      setMicProblem(true);
    }
  }

  return (
    <div className={cn("flex flex-col", lambing ? "-mt-1" : "gap-7")}>
      <div>
        <label htmlFor="check-description" className={FIELD_LABEL}>
          Describe it in your own words
        </label>
        <textarea
          id="check-description"
          aria-describedby="check-description-hint"
          value={value.text}
          onChange={(event) => onChange({ text: event.target.value })}
          rows={4}
          maxLength={2000}
          placeholder="Hal. Paika-ika siya since kahapon, after maglaro sa labas."
          className={lambing ? LAMBING_TEXTAREA : TEXTAREA}
        />
        <span
          id="check-description-hint"
          className={
            lambing
              ? "mt-1.5 block text-[13.5px] font-bold text-muted"
              : FIELD_HINT
          }
        >
          English, Filipino or Taglish are all fine.
        </span>
      </div>

      <div className={cn("flex flex-col", lambing ? "mt-3" : "gap-3")}>
        {!lambing && (
          <p className="text-[15px] font-extrabold text-ink">
            Or record a voice note
          </p>
        )}
        {recording && live ? (
          // The voice-note button becomes a recording bar while it listens,
          // with a live meter so the owner can see they're being heard.
          <div className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-ube bg-ube-tint py-2 pr-2 pl-4 text-ube-ink">
            <VoiceLevels
              stream={live.stream}
              startedAt={live.startedAt}
              limitMs={MAX_VOICE_NOTE_MS}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => recorder.current?.stop()}
            >
              <Square aria-hidden /> Stop recording
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              className={cn(
                "self-start",
                lambing && "h-[50px] shrink-0 px-[18px] text-[16px]",
              )}
              onClick={() => void startRecording()}
            >
              <Mic aria-hidden />
              {value.voiceNote ? "Record again" : "Record a voice note"}
            </Button>
            {lambing && (
              <p className="text-[13.5px] leading-snug font-bold text-muted">
                You can always type instead.
              </p>
            )}
          </div>
        )}
        <p aria-live="polite" className="sr-only">
          {recording
            ? "Recording started."
            : lambing
              ? ""
              : "You can always type instead."}
        </p>
        {micProblem && (
          <p role="alert" className="flex gap-2 font-semibold text-ink">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            Recording isn&apos;t available here. Please type instead.
          </p>
        )}
        {voiceUrl && !recording && lambing && (
          <VoicePlayer
            url={voiceUrl}
            seconds={noteSeconds}
            end={
              <button
                type="button"
                aria-label="Remove the voice note"
                onClick={() => onChange({ voiceNote: null })}
                className="-mr-1 flex size-9 shrink-0 items-center justify-center rounded-full text-paper-muted outline-hidden hover:bg-paper-line focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
              >
                <X aria-hidden className="size-[18px]" strokeWidth={2.4} />
              </button>
            }
          />
        )}
        {voiceUrl && !recording && !lambing && (
          <div className="flex flex-wrap items-center gap-3">
            <audio
              src={voiceUrl}
              controls
              aria-label="Your voice note"
              className="max-w-full"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange({ voiceNote: null })}
            >
              Remove
            </Button>
          </div>
        )}
      </div>

      {lambing && (
        <hr className="mt-[26px] mb-5 h-[1.5px] border-0 bg-paper-line" />
      )}
      <fieldset>
        <legend
          className={
            lambing
              ? "mb-3 font-heading text-[18px] font-semibold text-ink"
              : "mb-3 text-[15px] font-extrabold text-ink"
          }
        >
          Did your pet bite someone?
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {(lambing ? LAMBING_BITE_OPTIONS : BITE_OPTIONS).map((option) => (
            <OptionCard
              key={option.value}
              type="radio"
              name="bitten"
              value={option.value}
              checked={
                value.personBitten !== null &&
                value.personBitten === (option.value === "yes")
              }
              onChange={() =>
                onChange({ personBitten: option.value === "yes" })
              }
              label={option.label}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
}
