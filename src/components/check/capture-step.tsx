"use client";

import {
  Camera,
  CircleAlert,
  Eye,
  Footprints,
  ShieldCheck,
  Video,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { FaceBlurOutcome } from "@/lib/media/blur-faces";
import { preparePhoto } from "@/lib/media/prepare-photo";
import type { PrepareVideoStage } from "@/lib/media/prepare-video";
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

// How to film the three things owners check most. The where step comes
// after this one, so all three show rather than one for a tapped area.
const FILM_TIPS: readonly { Icon: LucideIcon; what: string; how: string }[] = [
  {
    Icon: Footprints,
    what: "A limp or the way they walk",
    how: "film from the side while they walk across the floor.",
  },
  {
    Icon: Eye,
    what: "Eyes, ears, mouth or skin",
    how: "use bright light and get close enough to fill the screen.",
  },
  {
    Icon: Wind,
    what: "Breathing or the belly",
    how: "film their side for 8 to 10 seconds while they rest.",
  },
];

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

// A big pressable card wrapped around a hidden file input. The input
// stays focusable, so the card draws the ring through `peer-focus-visible`.
const pickerCard = (picked: boolean) =>
  cn(
    "relative flex min-h-36 edge cursor-pointer flex-col items-center justify-center gap-3 rounded-card border-2 px-4 py-6 text-center depth-2",
    "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
    picked
      ? "border-ube bg-ube-tint text-ube-ink [--edge:var(--color-ube)]"
      : "border-line bg-snow text-ink [--edge:var(--color-line-edge)]",
  );

/**
 * A short clip (or a photo) of what's wrong, picked from two large cards.
 * Clips over 15 seconds get a slider to choose which part to keep.
 * Everything is cleaned in the browser before it's kept, so no location
 * data leaves the phone.
 *
 * The symptom check puts Continue and Skip in its flow footer and passes
 * `actions={false}`; the recovery check-in keeps the buttons here.
 */
export function CaptureStep({
  media,
  onMedia,
  onContinue,
  skipLabel = "Skip, I'll describe it",
  actions = true,
}: {
  media: CheckMedia | null;
  onMedia: (media: CheckMedia | null) => void;
  onContinue: () => void;
  /** The button for going on without a clip or photo. */
  skipLabel?: string;
  /** Draw Continue and Skip below the cards. */
  actions?: boolean;
}) {
  const [longClip, setLongClip] = useState<{
    file: File;
    duration: number;
  } | null>(null);
  const [start, setStart] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [stage, setStage] = useState<PrepareVideoStage | null>(null);
  const [blurOutcome, setBlurOutcome] = useState<FaceBlurOutcome | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const preview = useObjectUrl(media?.blob ?? null);
  const longClipPreview = useObjectUrl(longClip?.file ?? null);

  async function prepareClip(file: File, from: number) {
    setProgress(0);
    setStage("loading-blur");
    setBlurOutcome(null);
    try {
      const { prepareVideo } = await loadVideoTools();
      let summaryOutcome: FaceBlurOutcome = "skipped";
      const blob = await prepareVideo(file, {
        start: from,
        onStage: setStage,
        onProgress: setProgress,
        onBlurSummary: (summary) => {
          summaryOutcome = summary.outcome;
        },
      });
      setBlurOutcome(summaryOutcome);
      onMedia({ kind: "video", blob });
      setLongClip(null);
    } catch (error) {
      setProblem(problemOf(error));
    } finally {
      setProgress(null);
      setStage(null);
    }
  }

  async function pick(file: File | undefined, kind: CheckMedia["kind"]) {
    if (!file) return;
    setProblem(null);
    setBlurOutcome(null);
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
    <div className="flex flex-col gap-5">
      <p className="type-body">
        A short video helps most: up to {MAX_CLIP_SECONDS} seconds of your pet
        walking, breathing or moving. Keep people&apos;s faces out — we also
        check and blur faces on your phone when supported.
      </p>

      <div className="rounded-2xl bg-cloud p-4">
        <h3 className="mb-2 font-extrabold text-ink">How to film it</h3>
        <ul className="flex flex-col gap-2 type-body">
          {FILM_TIPS.map(({ Icon, what, how }) => (
            <li key={what} className="flex gap-3">
              <Icon
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-ube-ink"
              />
              <span>
                <span className="font-extrabold">{what}:</span> {how}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <div>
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
          <label htmlFor="clip" className={pickerCard(media?.kind === "video")}>
            <PickerIcon picked={media?.kind === "video"}>
              <Video aria-hidden className="size-7" />
            </PickerIcon>
            <span className="type-option">Record a clip</span>
            <span className="type-caption text-muted">
              Up to {MAX_CLIP_SECONDS} seconds
            </span>
          </label>
        </div>
        <div>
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
          <label
            htmlFor="still"
            className={pickerCard(media?.kind === "photo")}
          >
            <PickerIcon picked={media?.kind === "photo"}>
              <Camera aria-hidden className="size-7" />
            </PickerIcon>
            <span className="type-option">Take a photo</span>
            <span className="type-caption text-muted">One clear photo</span>
          </label>
        </div>
      </div>

      {longClip && longClipPreview && (
        <div className="flex flex-col gap-3 surface p-4">
          <video
            src={`${longClipPreview}#t=${start}`}
            muted
            playsInline
            className="aspect-video w-full rounded-2xl bg-ink object-contain"
          />
          <label className="flex flex-col gap-2 font-extrabold text-ink">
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
            variant="secondary"
            onClick={() => void prepareClip(longClip.file, start)}
            disabled={progress !== null}
          >
            Use this part
          </Button>
        </div>
      )}

      <p aria-live="polite" className="type-caption text-muted empty:hidden">
        {progress !== null &&
          (stage === "loading-blur"
            ? "Removing location data and starting on-phone face check…"
            : `Removing location data, checking and blurring people's faces, and shrinking the clip… ${Math.round(progress * 100)}%`)}
      </p>
      {/* Both paths re-encode the file in the browser (prepareVideo,
          preparePhoto), which drops its metadata: say so once it's done. */}
      {media && progress === null && (
        <p className="flex items-center gap-2 type-caption text-muted">
          <ShieldCheck aria-hidden className="size-4 shrink-0" />
          {media.kind === "video" && blurOutcome === "blurred"
            ? "Location data removed and people's faces blurred on your phone."
            : media.kind === "video" && blurOutcome === "checked"
              ? "Location data removed and checked for people's faces on your phone."
              : "Location and other hidden details removed on your phone."}
        </p>
      )}
      {problem && (
        <p role="alert" className="flex gap-2 font-semibold text-ink">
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
          className="aspect-video w-full rounded-card bg-ink"
        />
      )}
      {preview && media?.kind === "photo" && (
        // A local preview; there's nothing to optimize in a blob URL.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="Your photo"
          className="mx-auto aspect-square w-full max-w-xs rounded-card object-cover"
        />
      )}

      {actions && (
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
      )}
    </div>
  );
}

/** The round tile behind a picker card's icon. */
function PickerIcon({
  picked,
  children,
}: {
  picked: boolean;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-14 items-center justify-center rounded-full",
        picked ? "bg-ube text-white" : "bg-papaya-tint text-papaya-ink",
      )}
    >
      {children}
    </span>
  );
}
