"use client";

import { CircleAlert, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FIELD_HINT, FIELD_LABEL, TEXTAREA } from "@/components/ui/field";
import { OptionCard } from "@/components/ui/option-card";
import { useObjectUrl } from "@/lib/media/use-object-url";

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
  const stopTimer = useRef<number | null>(null);
  const unmounted = useRef(false);
  const [recording, setRecording] = useState(false);
  // The open microphone and when it started, for the live meter.
  const [live, setLive] = useState<{
    stream: MediaStream;
    startedAt: number;
  } | null>(null);
  const [micProblem, setMicProblem] = useState(false);
  const voiceUrl = useObjectUrl(value.voiceNote);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      if (stopTimer.current !== null) window.clearTimeout(stopTimer.current);
      const active = recorder.current;
      if (active && active.state === "recording") active.stop();
      active?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startRecording() {
    setMicProblem(false);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        if (stopTimer.current !== null) {
          window.clearTimeout(stopTimer.current);
          stopTimer.current = null;
        }
        stream?.getTracks().forEach((track) => track.stop());
        if (unmounted.current) return;
        onChange({ voiceNote: new Blob(chunks, { type: next.mimeType }) });
        setRecording(false);
        setLive(null);
      };
      next.start();
      recorder.current = next;
      setLive({ stream, startedAt: Date.now() });
      setRecording(true);
      stopTimer.current = window.setTimeout(() => {
        if (next.state === "recording") next.stop();
      }, MAX_VOICE_NOTE_MS);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (!unmounted.current) setMicProblem(true);
    }
  }

  return (
    <div className="flex flex-col gap-7">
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
          className={TEXTAREA}
        />
        <span id="check-description-hint" className={FIELD_HINT}>
          English, Filipino or Taglish are all fine.
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-[15px] font-extrabold text-ink">
          Or record a voice note
        </p>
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
              onClick={() => {
                if (recorder.current?.state === "recording") {
                  recorder.current.stop();
                }
              }}
            >
              <Square aria-hidden /> Stop recording
            </Button>
          </div>
        ) : (
          <Button
            variant="secondary"
            className="self-start"
            onClick={() => void startRecording()}
          >
            <Mic aria-hidden />
            {value.voiceNote ? "Record again" : "Record a voice note"}
          </Button>
        )}
        <p aria-live="polite" className="sr-only">
          {recording ? "Recording started." : "You can always type instead."}
        </p>
        {micProblem && (
          <p role="alert" className="flex gap-2 font-semibold text-ink">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            Recording isn&apos;t available here. Please type instead.
          </p>
        )}
        {voiceUrl && !recording && (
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

      <fieldset>
        <legend className="mb-3 text-[15px] font-extrabold text-ink">
          Did your pet bite someone?
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {BITE_OPTIONS.map((option) => (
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
