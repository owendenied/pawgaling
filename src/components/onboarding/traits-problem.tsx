"use client";

import { ImageOff } from "lucide-react";
import { useEffect, useRef } from "react";

import type { TraitsReading } from "@/app/(onboarding)/onboarding/actions";
import { ScreenMood } from "@/components/design/screen-mood";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/row";

import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

type Problem = Exclude<TraitsReading, { status: "found" }>;

function copy(problem: Problem, name: string, species: string) {
  switch (problem.status) {
    case "no-pet":
      return {
        title: "We couldn't find a pet in that photo",
        body: "Try another photo where your dog or cat is easy to see, or set the look yourself.",
        retry: false,
      };
    case "other-species":
      return {
        title: `This looks like a ${problem.seen}`,
        body: `You said ${name} is a ${species}. Choose another photo or change it to ${problem.seen}, or set the look yourself.`,
        retry: false,
      };
    case "busy":
      return {
        title: "Pawgaling is busy right now",
        body: "Lots of photos are being read. Try again in a moment, or set the look yourself.",
        retry: true,
      };
    case "timeout":
      return {
        title: "That took too long",
        body: "Your photo is fine. Try again, or set the look yourself.",
        retry: true,
      };
    case "limit":
      return {
        title: "That's a lot of photos for today",
        body: "You can set the look yourself now, or read a photo again tomorrow.",
        retry: false,
      };
    case "invalid":
    case "error":
      return {
        title: "We couldn't read that photo",
        body: "Try again, or set the look yourself.",
        retry: true,
      };
  }
}

/**
 * What the reveal step shows when the photo gave no traits: why, in plain
 * words, in a still bordered card, and a way forward. No pet and no
 * motion: something went wrong, so the screen stays calm (the `results`
 * mood). Setting the look by hand always works, so onboarding never
 * dead-ends on the photo reading.
 */
export function TraitsProblem({
  problem,
  name,
  species,
  onRetry,
  onChoosePhoto,
  onSetByHand,
}: {
  problem: Problem;
  name: string;
  species: string;
  onRetry: () => void;
  onChoosePhoto: () => void;
  onSetByHand: () => void;
}) {
  const { title, body, retry } = copy(problem, name, species);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [problem]);

  return (
    <ScreenMood mood="results" className="flex flex-col">
      <div className="flex flex-col gap-4 rounded-card border-2 border-line bg-snow p-5 md:p-6">
        <IconTile tone="cloud">
          <ImageOff />
        </IconTile>
        <h1
          ref={heading}
          tabIndex={-1}
          className="type-question text-ink outline-hidden"
        >
          {title}
        </h1>
        <p className="type-body">{body}</p>
      </div>
      <StepFooter>
        <Button
          size="lg"
          variant="secondary"
          className={FOOTER_BUTTON}
          onClick={onSetByHand}
        >
          Set the look yourself
        </Button>
        {retry ? (
          <Button size="lg" className={FOOTER_PRIMARY} onClick={onRetry}>
            Try again
          </Button>
        ) : (
          <Button size="lg" className={FOOTER_PRIMARY} onClick={onChoosePhoto}>
            {problem.status === "other-species"
              ? "Change the photo or species"
              : "Choose another photo"}
          </Button>
        )}
      </StepFooter>
    </ScreenMood>
  );
}
