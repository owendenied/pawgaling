"use client";

import type { FormEvent } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { PetPhoto } from "@/components/pets/pet-photo";
import { FlowQuestion } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { FIELD, LAMBING_FIELD } from "@/components/ui/field";
import { defaultAvatarTraits } from "@/lib/pets/avatar-presets";
import { OptionCard, OptionList } from "@/components/ui/option-card";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import type { PetDraft } from "./photo-step";
import { SpeciesFace } from "./species-face";
import { FOOTER_BUTTON, FOOTER_PRIMARY, StepFooter } from "./step-footer";

const SPECIES: readonly { value: Species; label: string }[] = [
  { value: "dog", label: "Dog" },
  { value: "cat", label: "Cat" },
];

// The new look shows each species as the app draws it, from the starting
// look every new pet begins with.
const FACES = {
  dog: { species: "dog", ...defaultAvatarTraits("dog") },
  cat: { species: "cat", ...defaultAvatarTraits("cat") },
} as const;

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
  const lambing = useLambing() !== null;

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
          className={cn("flex flex-col", lambing ? "gap-6" : "gap-7")}
          onSubmit={submit}
          noValidate
        >
          <div className="flex flex-col gap-2">
            <label
              htmlFor="pet-name"
              id="name-prompt"
              className="text-[15px] font-extrabold text-ink"
            >
              {lambing ? "Name" : <>Your pet&apos;s name</>}
            </label>
            <input
              id="pet-name"
              value={draft.name}
              onChange={(event) => onChange({ name: event.target.value })}
              maxLength={40}
              autoComplete="off"
              placeholder={lambing ? undefined : "Name"}
              required
              className={
                lambing
                  ? cn(LAMBING_FIELD, "font-heading text-[20px] font-semibold")
                  : FIELD
              }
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
                  media={
                    lambing ? (
                      <PetPhoto
                        species={option.value}
                        coat={FACES[option.value].coatPrimary}
                        traits={FACES[option.value]}
                        size={64}
                        className="bg-muzzle"
                      />
                    ) : (
                      <SpeciesFace
                        species={option.value}
                        className="size-20 md:size-20"
                      />
                    )
                  }
                  layout="tile"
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
