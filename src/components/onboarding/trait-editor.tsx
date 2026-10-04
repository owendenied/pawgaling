"use client";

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
    <label className="flex flex-col gap-2 font-extrabold">
      {label}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-20 cursor-pointer rounded-xl border-2 border-border bg-card p-1 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube"
      />
    </label>
  );
}

/** Lets the owner fix any trait the AI got wrong. Changes show live. */
export function TraitEditor({
  species,
  traits,
  onChange,
}: {
  species: Species;
  traits: AvatarTraits;
  onChange: (traits: AvatarTraits) => void;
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
    <section aria-labelledby="adjust-look" className="flex flex-col gap-5">
      <h2 id="adjust-look" className="text-xl font-extrabold">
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
