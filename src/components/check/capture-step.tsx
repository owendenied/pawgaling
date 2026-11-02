"use client";

import { Camera, CircleAlert, Video } from "lucide-react";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { preparePhoto } from "@/lib/media/prepare-photo";
import { MAX_CLIP_SECONDS } from "@/lib/media/video-limits";
import { useObjectUrl } from "@/lib/media/use-object-url";
import { cn } from "@/lib/utils";

export interface CheckMedia {
  kind: "video" | "photo";
  blob: Blob;
}

const PROBLEMS: Record<string, string> = {
  "not-video": "That file isn't a video. Choose another, or use a photo.",
  "not-image": "That file isn't a photo. Choose a JPG or PNG.",
  "too-big": "That file is too big. Choose a shorter video or a smaller photo.",
  unreadable: "We couldn't open that file. Try another one.",
  unsupported:
    "This browser can't prepare videos. Use a photo instead, or update your browser.",
};

// The video library is large, so it's only loaded once a video is picked.
const loadVideoTools = () => import("@/lib/media/prepare-video");

// Photo and video errors both say what went wrong in `problem`.
function problemOf(error: unknown): string {
  return error instanceof Error &&
    "problem" in error &&
    typeof error.problem === "string"
    ? error.problem
    : "unreadable";
}

const time = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const pickerClass = cn(
  buttonVariants({ variant: "secondary" }),
  "cursor-pointer peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube",
);

/**
 * A short clip (or a photo) of what's wrong. Clips over 15 seconds get a
 * slider to choose which part to keep. Everything is cleaned in the
 * browser before it's kept, so no location data leaves the phone.
 */
export function CaptureStep({
  media,
  onMedia,
  onContinue,
  skipLabel = "Skip, I'll describe it",
}: {
  media: CheckMedia | null;
  onMedia: (media: CheckMedia | null) => void;
  onContinue: () => void;
  /** The button for going on without a clip or photo. */
  skipLabel?: string;
}) {
  const [longClip, setLongClip] = useState<{
    file: File;
    duration: number;
  } | null>(null);
  const [start, setStart] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const preview = useObjectUrl(media?.blob ?? null);
  const longClipPreview = useObjectUrl(longClip?.file ?? null);

  async function prepareClip(file: File, from: number) {
    setProgress(0);
    try {
      const { prepareVideo } = await loadVideoTools();
      const blob = await prepareVideo(file, {
        start: from,
        onProgress: setProgress,
      });
      onMedia({ kind: "video", blob });
      setLongClip(null);
    } catch (error) {
      setProblem(problemOf(error));
    } finally {
      setProgress(null);
    }
  }

  async function pick(file: File | undefined, kind: CheckMedia["kind"]) {
    if (!file) return;
    setProblem(null);
    onMedia(null);
    try {
      if (kind === "photo") {
        onMedia({ kind, blob: await preparePhoto(file) });
        return;
      }
      const { readVideoDuration } = await loadVideoTools();
      const duration = await readVideoDuration(file);
      setStart(0);
      if (duration > MAX_CLIP_SECONDS) setLongClip({ file, duration });
      else await prepareClip(file, 0);
    } catch (error) {
      setProblem(problemOf(error));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        A short video helps most: up to {MAX_CLIP_SECONDS} seconds of your pet
        walking, breathing or moving. Keep people&apos;s faces out.
      </p>

      <div className="flex flex-wrap gap-3">
        <input
          id="clip"
          type="file"
          accept="video/*"
          className="peer sr-only"
          onChange={(event) => {
            void pick(event.target.files?.[0], "video");
            event.target.value = "";
          }}
        />
        <label htmlFor="clip" className={pickerClass}>
          <Video aria-hidden /> Record or choose a video
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        <input
          id="still"
          type="file"
          accept="image/*"
          className="peer sr-only"
          onChange={(event) => {
            void pick(event.target.files?.[0], "photo");
            event.target.value = "";
          }}
        />
        <label htmlFor="still" className={pickerClass}>
          <Camera aria-hidden /> Use a photo instead
        </label>
      </div>

      {longClip && longClipPreview && (
        <div className="flex flex-col gap-3 rounded-3xl border-2 border-border bg-card p-4">
          <video
            src={`${longClipPreview}#t=${start}`}
            muted
            playsInline
            className="aspect-video w-full rounded-2xl bg-ink object-contain"
          />
          <label className="flex flex-col gap-2 font-extrabold">
            Keep {time(start)} to{" "}
            {time(Math.min(start + MAX_CLIP_SECONDS, longClip.duration))}
            <input
              type="range"
              min={0}
              max={Math.max(0, longClip.duration - MAX_CLIP_SECONDS)}
              step={0.5}
              value={start}
              onChange={(event) => setStart(Number(event.target.value))}
              className="accent-ube"
            />
          </label>
          <Button
            onClick={() => void prepareClip(longClip.file, start)}
            disabled={progress !== null}
          >
            Use this part
          </Button>
        </div>
      )}

      <p aria-live="polite" className="text-muted-foreground">
        {progress !== null &&
          `Preparing the clip… ${Math.round(progress * 100)}%`}
      </p>
      {problem && (
        <p role="alert" className="flex gap-2">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {PROBLEMS[problem] ?? PROBLEMS.unreadable}
        </p>
      )}

      {preview && media?.kind === "video" && (
        <video
          src={preview}
          controls
          playsInline
          aria-label="Your clip"
          className="aspect-video w-full rounded-3xl border-2 border-border bg-ink"
        />
      )}
      {preview && media?.kind === "photo" && (
        // A local preview; there's nothing to optimize in a blob URL.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="Your photo"
          className="aspect-square w-full max-w-xs rounded-3xl border-2 border-border object-cover"
        />
      )}

      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <Button
          size="lg"
          className="flex-1"
          disabled={!media}
          onClick={onContinue}
        >
          Continue
        </Button>
        <Button size="lg" variant="ghost" onClick={onContinue}>
          {skipLabel}
        </Button>
      </div>
    </div>
  );
}
