"use client";

import { Camera, IdCard, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition, type ReactNode } from "react";

import {
  readCard,
  saveScannedRecords,
  type CardReading,
} from "@/app/(app)/records/scan/actions";
import { LoadingTips } from "@/components/design/loading-tips";
import { PawLoader } from "@/components/design/paw-loader";
import { useLambing } from "@/components/lambing/look-context";
import { FlowStage } from "@/components/lambing/flow-stage";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { manilaDay } from "@/lib/format/dates";
import {
  PhotoError,
  preparePhoto,
  type PhotoProblem,
} from "@/lib/media/prepare-photo";
import type {
  CardPiiDetectionResult,
  RedactionBox,
} from "@/lib/media/redact-card";
import { useObjectUrl } from "@/lib/media/use-object-url";
import { discardCard } from "@/lib/records/card-actions";
import { uploadCard } from "@/lib/records/upload-card";
import type { Species } from "@/lib/types/common";
import type { RecordFields } from "@/lib/types/records";
import { cn } from "@/lib/utils";

import { CardRedactionPreview } from "./card-redaction-preview";
import { ScannedCard } from "./scanned-card";
import { FieldProblem } from "./record-fields";
import {
  completeRecords,
  ScannedLines,
  type ScannedLine,
} from "./scanned-lines";

/** A made-up vaccine card for the demo, in public/demo. */
const SAMPLE_CARD_URL = "/demo/sample-card.jpg";

const LINES_FORM = "scanned-lines";

// Tips that fit while a card is read: about records and reminders.
const SCAN_TIPS = [
  "Your vet summary collects every check, record and dose in one page.",
  "Reminders arrive by email, so they work on any phone.",
  "Every line stays editable: fix anything the photo got wrong.",
] as const;

// Cards have small handwriting, so they keep more pixels than pet photos.
const CARD_MAX_SIDE = 1600;
const MANUAL_HEADER_ID = "manual-header";

// On-device OCR and blackout helpers stay out of the initial page bundle.
const loadRedactionTools = () => import("@/lib/media/redact-card");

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
 * nothing is uploaded or saved, and the recorded card is read. Each step
 * is a flow screen (FlowQuestion moves focus to its heading), and the
 * bar shows photo, reading, review.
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
  const [redactionBoxes, setRedactionBoxes] = useState<RedactionBox[]>([]);
  const [piiStatus, setPiiStatus] = useState<
    CardPiiDetectionResult["status"] | null
  >(null);
  const [checkingPii, setCheckingPii] = useState(false);
  const [photoDims, setPhotoDims] = useState({ width: 0, height: 0 });
  const [saveProblem, setSaveProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [today] = useState(() => manilaDay(new Date()));
  const lambing = useLambing() !== null;
  const photoUrl = useObjectUrl(photo);
  // Ignores stale on-phone OCR results if the owner picks another photo.
  const scanToken = useRef(0);
  // The uploaded photo's path, kept so a retry doesn't upload it again
  // unless the owner changed the photo or its blackout boxes.
  const uploaded = useRef<{
    photo: Blob;
    redactionKey: string;
    path: string;
  } | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    setPhotoProblem(null);
    const token = ++scanToken.current;
    setRedactionBoxes([]);
    setPiiStatus(null);
    setPhotoDims({ width: 0, height: 0 });
    try {
      const cleaned = await preparePhoto(file, CARD_MAX_SIDE);
      if (scanToken.current !== token) return;
      setPhoto(cleaned);
      setCheckingPii(true);
      void (async () => {
        try {
          const { detectCardPii } = await loadRedactionTools();
          const result = await detectCardPii(cleaned);
          if (scanToken.current !== token) return;
          setPiiStatus(result.status);
          setRedactionBoxes(result.boxes);
          if (result.imageWidth > 0 && result.imageHeight > 0) {
            setPhotoDims({
              width: result.imageWidth,
              height: result.imageHeight,
            });
          }
        } catch {
          if (scanToken.current !== token) return;
          setPiiStatus("unavailable");
        } finally {
          if (scanToken.current === token) setCheckingPii(false);
        }
      })();
    } catch (error) {
      setPhotoProblem(
        error instanceof PhotoError ? error.problem : "unreadable",
      );
    } finally {
      setPreparing(false);
    }
  }

  function toggleBox(id: string) {
    setRedactionBoxes((prev) =>
      prev.map((box) =>
        box.id === id ? { ...box, enabled: !box.enabled } : box,
      ),
    );
  }

  function setAllBoxes(enabled: boolean) {
    setRedactionBoxes((prev) => prev.map((box) => ({ ...box, enabled })));
  }

  async function toggleHeaderCover() {
    const exists = redactionBoxes.some((box) => box.id === MANUAL_HEADER_ID);
    if (exists) {
      setRedactionBoxes((prev) =>
        prev.filter((box) => box.id !== MANUAL_HEADER_ID),
      );
      return;
    }
    if (photoDims.width <= 0 || photoDims.height <= 0) return;
    const { createHeaderCoverBox } = await loadRedactionTools();
    const headerBox = createHeaderCoverBox(
      photoDims.width,
      photoDims.height,
      MANUAL_HEADER_ID,
    );
    setRedactionBoxes((prev) => [headerBox, ...prev]);
  }

  // The demo's made-up card (no real names), which matches the recorded
  // reading the demo shows, so it can be tried without a card at hand.
  async function pickSampleCard() {
    setPreparing(true);
    try {
      const response = await fetch(SAMPLE_CARD_URL);
      if (!response.ok) throw new Error(`${response.status}`);
      const blob = await response.blob();
      await pick(new File([blob], "sample-card.jpg", { type: blob.type }));
    } catch {
      setPreparing(false);
      setPhotoProblem("unreadable");
    }
  }

  async function read() {
    if (!photo) return;
    setStep({ name: "reading" });
    let path: string | null = null;
    if (saving) {
      const activeBoxes = redactionBoxes.filter((box) => box.enabled);
      const redactionKey = activeBoxes
        .map((box) => `${box.x},${box.y},${box.width},${box.height}`)
        .join("|");
      if (
        uploaded.current?.photo !== photo ||
        uploaded.current.redactionKey !== redactionKey
      ) {
        const previousPath = uploaded.current?.path;
        if (previousPath) void discardCard(previousPath);
        try {
          const photoToUpload =
            activeBoxes.length > 0
              ? await (
                  await loadRedactionTools()
                ).applyRedactionBoxes(photo, redactionBoxes)
              : photo;
          uploaded.current = {
            photo,
            redactionKey,
            path: await uploadCard(photoToUpload),
          };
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
    scanToken.current += 1;
    const path = uploaded.current?.path;
    uploaded.current = null;
    // Best effort: a card nobody saved records from shouldn't linger.
    if (path) void discardCard(path);
    setPhoto(null);
    setRedactionBoxes([]);
    setPiiStatus(null);
    setCheckingPii(false);
    setPhotoDims({ width: 0, height: 0 });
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

  const typeInstead = (primary: boolean) => (
    <Link
      href={`/records/new?pet=${petId}`}
      onClick={() => {
        if (uploaded.current) void discardCard(uploaded.current.path);
      }}
      className={buttonVariants({
        variant: primary ? "default" : "secondary",
        size: "lg",
      })}
    >
      Type them in yourself
    </Link>
  );

  let body: ReactNode;
  let footer: ReactNode = null;
  let stepIndex = 0;

  if (step.name === "reading") {
    stepIndex = 1;
    body = (
      <FlowQuestion
        stepKey="reading"
        title={`Reading ${petName}'s card…`}
        description="This takes a few seconds."
      >
        <div className="flex flex-col items-center gap-8 py-6">
          <PawLoader
            label={`Reading ${petName}'s card`}
            className="scale-150"
          />
          <LoadingTips tips={SCAN_TIPS} />
        </div>
      </FlowQuestion>
    );
  } else if (step.name === "problem") {
    stepIndex = 1;
    const { title, body: words, retry } = PROBLEMS[step.problem];
    body = (
      <FlowQuestion
        stepKey={`problem-${step.problem}`}
        title={title}
        description={words}
      >
        <div className="flex flex-col gap-3 sm:flex-row [&>*]:flex-1">
          <Button variant="secondary" size="lg" onClick={startOver}>
            Use another photo
          </Button>
          {retry && typeInstead(false)}
        </div>
      </FlowQuestion>
    );
    footer = retry ? (
      <Button size="lg" onClick={() => void read()}>
        Try again
      </Button>
    ) : (
      typeInstead(true)
    );
  } else if (step.name === "confirm") {
    stepIndex = 2;
    const ready = completeRecords(step.lines, today) !== null;
    const count = step.lines.length;
    const card = {
      photoUrl: photoUrl ?? "",
      petName,
      boxes: redactionBoxes,
      imageWidth: photoDims.width,
      imageHeight: photoDims.height,
    };
    body = (
      <FlowQuestion
        stepKey="confirm"
        title="Check what we read"
        description={
          lambing
            ? "Every line stays editable: fix anything the photo got wrong."
            : undefined
        }
      >
        {lambing && photoUrl && (
          <>
            {/* Desktop: the card is what the stage looks at; phones see
                it here, under the question. */}
            <FlowStage inline={false}>
              <div className="absolute inset-x-20 top-1/2 mx-auto max-w-[620px] -translate-y-1/2">
                <ScannedCard stage {...card} />
              </div>
            </FlowStage>
            <div className="mb-5 lg:hidden">
              <ScannedCard {...card} />
            </div>
          </>
        )}
        <ScannedLines
          id={LINES_FORM}
          lines={step.lines}
          onLinesChange={(lines) => setStep({ ...step, lines })}
          partlyUnreadable={step.partlyUnreadable}
          species={species}
          today={today}
          problem={saveProblem}
          onSave={save}
        />
      </FlowQuestion>
    );
    footer = (
      <>
        {/* The new look's header goes back to the photo instead. */}
        {!lambing && (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={startOver}
          >
            Use another photo
          </Button>
        )}
        <Button
          type="submit"
          form={LINES_FORM}
          size="lg"
          disabled={!ready || pending}
          aria-label={pending ? "Saving" : undefined}
        >
          {pending ? (
            <PawLoader tone="white" label="Saving" />
          ) : count === 1 ? (
            "Save 1 record"
          ) : (
            `Save ${count} records`
          )}
        </Button>
      </>
    );
  } else {
    body = (
      <FlowQuestion
        stepKey="photo"
        title="Scan a card"
        description={`Read the vaccine and deworming lines from ${petName}'s card. You check every line before it's saved.`}
      >
        {/* The privacy note leads the step, before any photo is taken. */}
        <div className="flex gap-3 rounded-2xl bg-ube-tint p-4 font-semibold text-ube-ink">
          <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
          <p>
            <span className="font-extrabold">Before you take the photo,</span>{" "}
            cover or crop out names, addresses and phone numbers. Card photos
            are read by Google&apos;s Gemini free tier, and people at Google may
            see them.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <p id="card-hint" className="type-body">
            The vaccine or deworming page, flat, in good light, with every line
            in view.
          </p>
          {readingBusy && (
            <p className="type-body">
              Card reading is busy today. If it can&apos;t read yours, you can
              type the records in yourself.
            </p>
          )}
          {photoUrl && (
            <CardRedactionPreview
              photoUrl={photoUrl}
              petName={petName}
              imageWidth={photoDims.width}
              imageHeight={photoDims.height}
              checking={checkingPii}
              status={piiStatus}
              boxes={redactionBoxes}
              onToggleBox={toggleBox}
              onSetAllBoxes={setAllBoxes}
              onToggleHeaderCover={() => void toggleHeaderCover()}
              hasHeaderCover={redactionBoxes.some(
                (box) => box.id === MANUAL_HEADER_ID,
              )}
              onDimensionsLoaded={(width, height) =>
                setPhotoDims((prev) =>
                  prev.width > 0 && prev.height > 0 ? prev : { width, height },
                )
              }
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
          {photoUrl ? (
            <label
              htmlFor="card-photo"
              className={cn(
                buttonVariants({ variant: "secondary" }),
                "cursor-pointer self-start peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
              )}
            >
              <Camera aria-hidden />
              {preparing ? "Preparing…" : "Choose another photo"}
            </label>
          ) : (
            // The whole dashed area is the picker's label, so it's one big
            // target on a phone.
            <label
              htmlFor="card-photo"
              className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-input bg-cloud px-6 py-8 text-center peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube peer-focus-visible:outline-solid"
            >
              <span className="mb-1 flex size-14 items-center justify-center rounded-2xl bg-sky-tint text-sky-ink">
                <Camera aria-hidden className="size-7" />
              </span>
              <span className="type-option text-ink">
                {preparing ? "Preparing…" : "Add a photo"}
              </span>
              <span className="type-caption text-muted">
                Take one now, or choose one you have.
              </span>
            </label>
          )}
          {photoProblem && (
            <FieldProblem>{PHOTO_PROBLEMS[photoProblem]}</FieldProblem>
          )}
          {!saving && !photoUrl && (
            <Button
              variant="secondary"
              disabled={preparing}
              onClick={() => void pickSampleCard()}
              className="self-start"
            >
              <IdCard aria-hidden />
              Use the sample card
            </Button>
          )}
        </div>
      </FlowQuestion>
    );
    footer = (
      <Button
        size="lg"
        disabled={!photo || preparing}
        onClick={() => void read()}
      >
        Read the card
      </Button>
    );
  }

  return (
    <FlowShell
      petId={petId}
      closeHref={`/records?pet=${petId}`}
      closeLabel="Close the scan"
      confirmClose={
        photo
          ? {
              title: "Leave the scan?",
              description: "Nothing from this card is saved yet.",
            }
          : undefined
      }
      progress={{ value: stepIndex, max: 3, label: "Scanning a card" }}
      onBack={
        lambing && step.name === "confirm"
          ? () => setStep({ name: "photo" })
          : undefined
      }
      footer={footer}
    >
      {body}
    </FlowShell>
  );
}
