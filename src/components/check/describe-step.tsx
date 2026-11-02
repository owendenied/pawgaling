"use client";

import { CircleAlert, Mic, Square } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import { useObjectUrl } from "@/lib/media/use-object-url";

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

/** The owner's own words, typed or as a voice note, and whether anyone was bitten. */
export function DescribeStep({
  value,
  onChange,
  onBack,
  onContinue,
}: {
  value: Description;
  onChange: (changes: Partial<Description>) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [micProblem, setMicProblem] = useState(false);
  const voiceUrl = useObjectUrl(value.voiceNote);
  const ready =
    (value.text.trim() !== "" || value.voiceNote !== null) &&
    value.personBitten !== null;

  async function startRecording() {
    setMicProblem(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        onChange({ voiceNote: new Blob(chunks, { type: next.mimeType }) });
        setRecording(false);
      };
      next.start();
      recorder.current = next;
      setRecording(true);
      window.setTimeout(() => {
        if (next.state === "recording") next.stop();
      }, MAX_VOICE_NOTE_MS);
    } catch {
      setMicProblem(true);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2 font-extrabold">
        Describe it in your own words
        <span className="font-normal text-muted">
          English, Filipino or Taglish are all fine.
        </span>
        <textarea
          value={value.text}
          onChange={(event) => onChange({ text: event.target.value })}
          rows={4}
          maxLength={2000}
          placeholder="Hal. Paika-ika siya since kahapon, after maglaro sa labas."
          className="rounded-2xl border-2 border-input bg-card p-4 font-normal outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        />
      </label>

      <div className="flex flex-col gap-3">
        <p className="font-extrabold">Or record a voice note</p>
        {recording ? (
          <Button variant="secondary" onClick={() => recorder.current?.stop()}>
            <Square aria-hidden /> Stop recording
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => void startRecording()}>
            <Mic aria-hidden />
            {value.voiceNote ? "Record again" : "Record a voice note"}
          </Button>
        )}
        <p aria-live="polite" className="text-muted">
          {recording
            ? "Recording… up to a minute."
            : "You can always type instead."}
        </p>
        {micProblem && (
          <p role="alert" className="flex gap-2">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            Recording isn&apos;t available here. Please type instead.
          </p>
        )}
        {voiceUrl && !recording && (
          <div className="flex flex-wrap items-center gap-3">
            <audio src={voiceUrl} controls aria-label="Your voice note" />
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

      <ChoicePills
        legend="Did your pet bite someone?"
        name="bitten"
        options={BITE_OPTIONS}
        value={
          value.personBitten === null ? null : value.personBitten ? "yes" : "no"
        }
        onChange={(answer) => onChange({ personBitten: answer === "yes" })}
      />

      <div className="flex gap-3">
        <Button size="lg" variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button
          size="lg"
          className="flex-1"
          disabled={!ready}
          onClick={onContinue}
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
