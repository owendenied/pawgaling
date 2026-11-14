"use client";

import { PawPrint } from "lucide-react";
import type { FormEvent } from "react";

import { SpeechBubble } from "@/components/design/speech-bubble";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { FIELD } from "@/components/ui/field";
import { OptionCard, OptionList } from "@/components/ui/option-card";
import type { Species } from "@/lib/types/common";

import type { PetDraft } from "./photo-step";
import { SpeciesFace } from "./species-face";
import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

const SPECIES: readonly { value: Species; label: string }[] = [
  { value: "dog", label: "Dog" },
  { value: "cat", label: "Cat" },
];

/**
 * The pet's name, then dog or cat. The bubble asks for the name (a
 * prompt, never health text), so the field's own label is for screen
 * readers only and the bubble isn't said twice.
 */
export function NameStep({
  draft,
  onChange,
  onBack,
  onContinue,
  focusOnMount = true,
}: {
  draft: PetDraft;
  onChange: (changes: Partial<Omit<PetDraft, "photoUrl">>) => void;
  /** Missing when there's no step before this one. */
  onBack?: () => void;
  onContinue: () => void;
  focusOnMount?: boolean;
}) {
  const ready = draft.name.trim() !== "" && draft.species !== null;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (ready) onContinue();
  }

  return (
    <>
      <FlowQuestion
        stepKey="name"
        title="Let's meet your pet"
        focusOnMount={focusOnMount}
      >
        <form
          id="name-step"
          className="flex flex-col gap-7"
          onSubmit={submit}
          noValidate
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <span
                aria-hidden
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ube-tint text-ube-ink"
              >
                <PawPrint className="size-7" />
              </span>
              <SpeechBubble tail="left">
                <span id="name-prompt">What&apos;s your pet&apos;s name?</span>
              </SpeechBubble>
            </div>
            <label htmlFor="pet-name" className="sr-only">
              Your pet&apos;s name
            </label>
            <input
              id="pet-name"
              value={draft.name}
              onChange={(event) => onChange({ name: event.target.value })}
              maxLength={40}
              autoComplete="off"
              placeholder="Name"
              required
              className={FIELD}
            />
          </div>

          <OptionList legend="Dog or cat?">
            <div className="grid grid-cols-2 gap-3">
              {SPECIES.map((option) => (
                <OptionCard
                  key={option.value}
                  type="radio"
                  name="species"
                  value={option.value}
                  checked={draft.species === option.value}
                  onChange={() => onChange({ species: option.value })}
                  label={option.label}
                  media={<SpeciesFace species={option.value} />}
                />
              ))}
            </div>
          </OptionList>
        </form>
      </FlowQuestion>
      <StepFooter>
        {onBack && (
          <Button
            variant="secondary"
            size="lg"
            className={FOOTER_BUTTON}
            onClick={onBack}
          >
            Back
          </Button>
        )}
        <Button
          size="lg"
          className={FOOTER_PRIMARY}
          disabled={!ready}
          onClick={() => submit()}
        >
          Continue
        </Button>
      </StepFooter>
    </>
  );
}
