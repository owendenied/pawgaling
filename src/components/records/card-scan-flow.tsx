"use client";

import { Camera, LoaderCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import {
  readCard,
  saveScannedRecords,
  type CardReading,
} from "@/app/(app)/records/scan/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { manilaDay } from "@/lib/format/dates";
import {
  PhotoError,
  preparePhoto,
  type PhotoProblem,
} from "@/lib/media/prepare-photo";
import { useObjectUrl } from "@/lib/media/use-object-url";
import { discardCard } from "@/lib/records/card-actions";
import { uploadCard } from "@/lib/records/upload-card";
import type { Species } from "@/lib/types/common";
import type { RecordFields } from "@/lib/types/records";
import { cn } from "@/lib/utils";

import { FieldProblem } from "./record-fields";
import { ScannedLines, type ScannedLine } from "./scanned-lines";

// Cards have small handwriting, so they keep more pixels than pet photos.
const CARD_MAX_SIDE = 1600;

const PHOTO_PROBLEMS: Record<PhotoProblem, string> = {
  "not-image": "That file isn't a photo. Choose a JPG or PNG.",
  "too-big": "That photo is over 15 MB. Choose a smaller one.",
  unreadable: "We couldn't open that photo. Try a JPG or PNG.",
};

type Problem = Exclude<CardReading, { status: "found" }>["status"] | "upload";

const PROBLEMS: Record<
  Problem,
  { title: string; body: string; retry: boolean }
> = {
  empty: {
    title: "We couldn't find any lines on this card",
    body: "Try a sharper photo of the vaccine or deworming page, in good light, or type the records in yourself.",
    retry: false,
  },
  busy: {
    title: "Pawgaling is busy right now",
    body: "Lots of photos are being read. Try again in a moment, or type the records in yourself.",
    retry: true,
  },
  timeout: {
    title: "That took too long",
    body: "Your photo is fine. Try again, or type the records in yourself.",
    retry: true,
  },
  limit: {
    title: "That's a lot of cards for today",
    body: "You can type the records in yourself now, or scan again tomorrow.",
    retry: false,
  },
  invalid: {
    title: "We couldn't read that card",
    body: "Try again, or type the records in yourself.",
    retry: true,
  },
  error: {
    title: "We couldn't read that card",
    body: "Try again, or type the records in yourself.",
    retry: true,
  },
  upload: {
    title: "The photo didn't upload",
    body: "Check your connection and try again, or type the records in yourself.",
    retry: true,
  },
};

type Step =
  | { name: "photo" }
  | { name: "reading" }
  | { name: "problem"; problem: Problem }
  | {
      name: "confirm";
      lines: ScannedLine[];
      partlyUnreadable: boolean;
    };

/**
 * Card photo → records: the owner picks a photo of the vaccine or
 * deworming card, the AI reads its lines, and the owner checks, fixes,
 * removes or adds lines before saving them. The photo is cleaned in the
 * browser and uploaded straight to private storage first. In the demo
 * nothing is uploaded or saved, and the recorded card is read.
 */
export function CardScanFlow({
  petId,
  petName,
  species,
  saving,
  readingBusy = false,
}: {
  petId: string;
  petName: string;
  species: Species;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** True when today's card reading is nearly used up. */
  readingBusy?: boolean;
}) {
  const [step, setStep] = useState<Step>({ name: "photo" });
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [photoProblem, setPhotoProblem] = useState<PhotoProblem | null>(null);
  const [saveProblem, setSaveProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [today] = useState(() => manilaDay(new Date()));
  const photoUrl = useObjectUrl(photo);
  // The uploaded photo's path, kept so a retry doesn't upload it again.
  const uploaded = useRef<{ photo: Blob; path: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Each new step puts keyboard and screen reader focus on its heading.
  useEffect(() => {
    if (step.name !== "photo") heading.current?.focus();
  }, [step.name]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    setPhotoProblem(null);
    try {
      setPhoto(await preparePhoto(file, CARD_MAX_SIDE));
    } catch (error) {
      setPhotoProblem(
        error instanceof PhotoError ? error.problem : "unreadable",
      );
    } finally {
      setPreparing(false);
    }
  }

  async function read() {
    if (!photo) return;
    setStep({ name: "reading" });
    let path: string | null = null;
    if (saving) {
      if (uploaded.current?.photo !== photo) {
        try {
          uploaded.current = { photo, path: await uploadCard(photo) };
        } catch {
          setStep({ name: "problem", problem: "upload" });
          return;
        }
      }
      path = uploaded.current.path;
    }
    let reading: CardReading;
    try {
      reading = await readCard({ petId, photoPath: path });
    } catch {
      // Usually the connection dropped while waiting.
      reading = { status: "error" };
    }
    if (reading.status !== "found") {
      setStep({ name: "problem", problem: reading.status });
      return;
    }
    setSaveProblem(null);
    setStep({
      name: "confirm",
      partlyUnreadable: reading.partlyUnreadable,
      lines: reading.items.map((item, key) => ({
        key,
        form: {
          kind: item.kind,
          name: item.name,
          givenOn: item.givenOn ?? "",
          nextDueOn: item.nextDueOn ?? "",
        },
        dateUnread: item.givenOn === null,
      })),
    });
  }

  function startOver() {
    const path = uploaded.current?.path;
    uploaded.current = null;
    // Best effort: a card nobody saved records from shouldn't linger.
    if (path) void discardCard(path);
    setPhoto(null);
    setStep({ name: "photo" });
  }

  function save(records: RecordFields[]) {
    if (!saving) {
      setSaveProblem(
        "This is the demo, so nothing is saved. Create an account to keep your pet's records.",
      );
      return;
    }
    startTransition(async () => {
      const result = await saveScannedRecords({
        petId,
        photoPath: uploaded.current?.path ?? null,
        records,
      });
      // Success redirects to Records; only an error comes back.
      if (result) setSaveProblem(result.error);
    });
  }

  const typeInstead = (
    <Link
      href={`/records/new?pet=${petId}`}
      onClick={() => {
        if (uploaded.current) void discardCard(uploaded.current.path);
      }}
      className={buttonVariants({ variant: "secondary", size: "lg" })}
    >
      Type them in yourself
    </Link>
  );

  if (step.name === "reading") {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <LoaderCircle
          aria-hidden
          className="size-10 text-ube motion-safe:animate-spin"
        />
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-extrabold outline-none"
        >
          Reading {petName}&apos;s card…
        </h2>
        <p className="text-muted-foreground">This takes a few seconds.</p>
      </div>
    );
  }

  if (step.name === "problem") {
    const { title, body, retry } = PROBLEMS[step.problem];
    return (
      <div className="flex flex-col gap-4">
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-extrabold outline-none"
        >
          {title}
        </h2>
        <p className="text-lg text-muted-foreground">{body}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {retry && (
            <Button size="lg" onClick={() => void read()}>
              Try again
            </Button>
          )}
          <Button variant="secondary" size="lg" onClick={startOver}>
            Use another photo
          </Button>
          {typeInstead}
        </div>
      </div>
    );
  }

  if (step.name === "confirm") {
    return (
      <div className="flex flex-col gap-4">
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-extrabold outline-none"
        >
          Check what we read
        </h2>
        <ScannedLines
          initial={step.lines}
          partlyUnreadable={step.partlyUnreadable}
          species={species}
          today={today}
          saving={pending}
          problem={saveProblem}
          onSave={save}
          onStartOver={startOver}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-3 rounded-2xl bg-secondary p-4">
        <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
        <p>
          <span className="font-extrabold">Before you take the photo,</span>{" "}
          cover or crop out names, addresses and phone numbers. Card photos are
          read by Google&apos;s Gemini free tier, and people at Google may see
          them.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <p className="font-extrabold">A photo of the card</p>
        <p id="card-hint" className="-mt-2 text-muted-foreground">
          The vaccine or deworming page, flat, in good light, with every line in
          view.
        </p>
        {readingBusy && (
          <p className="text-muted-foreground">
            Card reading is busy today. If it can&apos;t read yours, you can
            type the records in yourself.
          </p>
        )}
        {photoUrl && (
          // A local preview of the cleaned photo; there's nothing for the
          // image optimizer to do with a blob URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={`Photo of ${petName}'s card`}
            className="max-h-96 w-full rounded-3xl border-2 border-border object-contain"
          />
        )}
        <input
          id="card-photo"
          type="file"
          accept="image/*"
          aria-describedby="card-hint"
          className="peer sr-only"
          onChange={(event) => {
            void pick(event.target.files?.[0]);
            // Lets the owner pick the same file again after an error.
            event.target.value = "";
          }}
        />
        <label
          htmlFor="card-photo"
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "cursor-pointer self-start peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube",
          )}
        >
          <Camera aria-hidden />
          {preparing
            ? "Preparing…"
            : photo
              ? "Choose another photo"
              : "Take or choose a photo"}
        </label>
        {photoProblem && (
          <FieldProblem>{PHOTO_PROBLEMS[photoProblem]}</FieldProblem>
        )}
      </div>

      <div className="flex gap-3">
        <Link
          href={`/records?pet=${petId}`}
          className={buttonVariants({ variant: "secondary", size: "lg" })}
        >
          Cancel
        </Link>
        <Button
          size="lg"
          className="flex-1"
          disabled={!photo || preparing}
          onClick={() => void read()}
        >
          Read the card
        </Button>
      </div>
    </div>
  );
}
