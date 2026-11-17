"use client";

import { useId, type Ref } from "react";

import { ChoicePills } from "@/components/ui/choice-pills";
import { avatarPresetNames, getAvatarPreset } from "@/lib/pets/avatar-presets";
import type { Species } from "@/lib/types/common";
import {
  AVATAR_CHARMS,
  AVATAR_MARKINGS,
  avatarTraitsSchema,
  type AvatarTraits,
} from "@/lib/types/pet";

import { ColorPicker, type Swatch } from "./color-picker";
import {
  BUILD_OPTIONS,
  COAT_SWATCHES,
  COAT_TYPE_OPTIONS,
  EAR_OPTIONS,
  EYE_SWATCHES,
  FIGURE_OPTIONS,
  MUZZLE_OPTIONS,
  PATTERN_OPTIONS,
  TAIL_OPTIONS,
} from "./trait-options";

const INPUT =
  "min-h-11 w-full rounded-xl border-2 border-input bg-card px-3 font-normal outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";
const MARKING_LABELS = {
  eyebrows: "Eyebrow pips",
  muzzleMask: "Muzzle mask",
  blaze: "Blaze",
  socks: "Socks / boots",
} satisfies Record<(typeof AVATAR_MARKINGS)[number], string>;

function ColorField({
  label,
  value,
  fallback,
  swatches = COAT_SWATCHES,
  onChange,
}: {
  label: string;
  value: string | null;
  fallback?: string;
  swatches?: readonly Swatch[];
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <span className="font-extrabold" aria-hidden>
        {label}
      </span>
      <ColorPicker
        label={label}
        value={value ?? fallback ?? COAT_SWATCHES[0].hex}
        swatches={swatches}
        onChange={onChange}
      />
      {fallback && (
        <label className="flex min-h-8 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={value !== null}
            onChange={(event) =>
              onChange(event.target.checked ? fallback : null)
            }
            className="size-4 accent-ube"
          />
          {label} override
        </label>
      )}
    </div>
  );
}

/**
 * Lets the owner set or fix every part of the look. Changes show live on
 * the avatar. `headingRef` lets the onboarding reveal move focus here when
 * it opens the editor.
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
  const heading = useId();
  const appearance = avatarTraitsSchema.parse(traits);
  const set = (changes: Partial<AvatarTraits>) =>
    onChange({ ...appearance, ...changes });
  const variants = [
    { key: "pattern", label: "Coat pattern", options: PATTERN_OPTIONS },
    { key: "coatType", label: "Coat texture", options: COAT_TYPE_OPTIONS },
    { key: "muzzle", label: "Muzzle", options: MUZZLE_OPTIONS },
    { key: "tail", label: "Tail", options: TAIL_OPTIONS[species] },
    { key: "figure", label: "Figure", options: FIGURE_OPTIONS },
    { key: "build", label: "Size", options: BUILD_OPTIONS },
  ] as const;
  const skin = appearance.customSkin;

  return (
    <section id={id} aria-labelledby={heading} className="flex flex-col gap-5">
      <h2
        ref={headingRef}
        id={heading}
        tabIndex={-1}
        className="type-section text-ink outline-hidden"
      >
        Adjust the look
      </h2>
      <label className="flex flex-col gap-2 font-extrabold">
        Breed preset
        <select
          className={INPUT}
          value=""
          onChange={(event) => {
            const preset = getAvatarPreset(species, event.target.value);
            if (preset) onChange(preset);
          }}
        >
          <option value="">Choose a starting look</option>
          {avatarPresetNames(species).map((breed) => (
            <option key={breed}>{breed}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-4">
        {variants.map(({ key, label, options }) => (
          <label
            key={key}
            className="flex min-w-0 flex-col gap-2 font-extrabold"
          >
            {label}
            <select
              className={INPUT}
              value={
                options.some(({ value }) => value === appearance[key])
                  ? appearance[key]
                  : 0
              }
              onChange={(event) => set({ [key]: Number(event.target.value) })}
            >
              {options.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <ChoicePills
        legend="Ears"
        name={`${heading}-ears`}
        options={EAR_OPTIONS[species]}
        value={appearance.ears}
        onChange={(ears) => set({ ears })}
      />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-extrabold">Colors</legend>
        <ColorField
          label="Main coat"
          value={appearance.coatPrimary}
          onChange={(color) => color && set({ coatPrimary: color })}
        />
        <ColorField
          label="Second coat"
          value={appearance.coatSecondary}
          onChange={(color) => color && set({ coatSecondary: color })}
        />
        <ColorField
          label="Accent"
          value={appearance.coatTertiary}
          fallback="#C4814D"
          onChange={(coatTertiary) => set({ coatTertiary })}
        />
        <ColorField
          label="Left eye"
          value={appearance.eyeColorLeft}
          fallback="#8C6239"
          swatches={EYE_SWATCHES}
          onChange={(eyeColorLeft) => set({ eyeColorLeft })}
        />
        <ColorField
          label="Right eye"
          value={appearance.eyeColorRight}
          fallback="#8C6239"
          swatches={EYE_SWATCHES}
          onChange={(eyeColorRight) => set({ eyeColorRight })}
        />
      </fieldset>
      <fieldset className="flex flex-wrap gap-x-4">
        <legend className="font-extrabold">Markings</legend>
        {AVATAR_MARKINGS.map((marking) => (
          <label key={marking} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-ube"
              checked={appearance.markings.includes(marking)}
              onChange={(event) =>
                set({
                  markings: event.target.checked
                    ? [...appearance.markings, marking]
                    : appearance.markings.filter((value) => value !== marking),
                })
              }
            />
            {MARKING_LABELS[marking]}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
        <legend className="font-extrabold">Accessories</legend>
        {(
          [
            ["bandana", "Bandana"],
            ["recoveryCone", "Recovery cone"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-ube"
              checked={skin[key]}
              onChange={(event) =>
                set({ customSkin: { ...skin, [key]: event.target.checked } })
              }
            />
            {label}
          </label>
        ))}
        <label className="flex w-full flex-col gap-2 font-extrabold">
          Collar charm
          <select
            className={`${INPUT} capitalize`}
            value={skin.charm}
            onChange={(event) => {
              const charm = AVATAR_CHARMS.find(
                (value) => value === event.target.value,
              );
              if (charm) set({ customSkin: { ...skin, charm } });
            }}
          >
            {AVATAR_CHARMS.map((charm) => (
              <option key={charm}>{charm}</option>
            ))}
          </select>
        </label>
      </fieldset>
    </section>
  );
}
