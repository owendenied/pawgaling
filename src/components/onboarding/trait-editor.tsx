"use client";

import type { Ref } from "react";

import {
  BUILD_OPTIONS,
  EAR_OPTIONS,
  PATTERN_OPTIONS,
  TAIL_OPTIONS,
} from "@/components/avatar/trait-options";
import { ChoicePills } from "@/components/ui/choice-pills";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-2 font-extrabold text-ink">
      {label}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-20 cursor-pointer rounded-2xl border-2 border-input bg-snow p-1 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
      />
    </label>
  );
}

/**
 * Lets the owner fix any trait the photo reading got wrong. Changes show
 * live on the avatar above. `headingRef` lets the reveal move focus here
 * when it opens the editor.
 */
export function TraitEditor({
  species,
  traits,
  onChange,
  id,
  headingRef,
}: {
  species: Species;
  traits: AvatarTraits;
  onChange: (traits: AvatarTraits) => void;
  id?: string;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const set = (changes: Partial<AvatarTraits>) =>
    onChange({ ...traits, ...changes });
  const variants = [
    { key: "pattern", legend: "Coat", options: PATTERN_OPTIONS },
    { key: "ears", legend: "Ears", options: EAR_OPTIONS[species] },
    { key: "tail", legend: "Tail", options: TAIL_OPTIONS[species] },
    { key: "build", legend: "Size", options: BUILD_OPTIONS },
  ] as const;

  return (
    <section
      id={id}
      aria-labelledby="adjust-look"
      className="flex flex-col gap-5"
    >
      <h2
        ref={headingRef}
        id="adjust-look"
        tabIndex={-1}
        className="type-section text-ink outline-hidden"
      >
        Adjust the look
      </h2>
      <div className="flex gap-6">
        <ColorField
          label="Main color"
          value={traits.coatPrimary}
          onChange={(coatPrimary) => set({ coatPrimary })}
        />
        <ColorField
          label="Second color"
          value={traits.coatSecondary}
          onChange={(coatSecondary) => set({ coatSecondary })}
        />
      </div>
      {variants.map(({ key, legend, options }) => (
        <ChoicePills
          key={key}
          legend={legend}
          name={key}
          options={options}
          value={traits[key]}
          onChange={(value) => set({ [key]: value })}
        />
      ))}
    </section>
  );
}
