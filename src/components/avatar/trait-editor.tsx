"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { useEffect, useId, useRef, useState, type Ref } from "react";

import { useMoodTransition } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { ChoicePills } from "@/components/ui/choice-pills";
import { FIELD, FIELD_LABEL, LAMBING_FIELD } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { avatarPresetNames, getAvatarPreset } from "@/lib/pets/avatar-presets";
import type { Species } from "@/lib/types/common";
import {
  AVATAR_MARKINGS,
  avatarTraitsSchema,
  type AvatarTraits,
} from "@/lib/types/pet";

import { ColorPicker, type Swatch } from "./color-picker";
import {
  BUILD_OPTIONS,
  CHARM_OPTIONS,
  COAT_SWATCHES,
  COAT_TYPE_OPTIONS,
  EAR_OPTIONS,
  EYE_SWATCHES,
  FIGURE_OPTIONS,
  MARKING_LABELS,
  MUZZLE_OPTIONS,
  PATTERN_OPTIONS,
  TAIL_OPTIONS,
} from "./trait-options";

const CHECK = "flex min-h-11 items-center gap-2.5 text-[16px] font-semibold";
const BOX = "size-5 accent-ube";

// The look, in four small groups so the editor never becomes a wall of
// fields. Every group stays mounted (only hidden), so nothing resets.
export const TRAIT_GROUPS = [
  { key: "shape", label: "Shape" },
  { key: "coat", label: "Coat" },
  { key: "face", label: "Face" },
  { key: "extras", label: "Extras" },
] as const;

export type TraitGroup = (typeof TRAIT_GROUPS)[number]["key"];
export type TraitPart = "build" | "ears" | "tail" | "coatColor" | "pattern";

export interface TraitFocusRequest {
  group: TraitGroup;
  part?: TraitPart;
  /** Incrementing value so tapping the same pill again still focuses it. */
  nonce: number;
}

/**
 * Type guard for URL query parameters targeting a `TraitEditor` tab.
 *
 * @param value - Candidate tab name.
 * @returns True when `value` matches a valid tab key.
 */
export function isTraitGroup(value: string): value is TraitGroup {
  return TRAIT_GROUPS.some((item) => item.key === value);
}

const PART_FOCUS =
  "rounded-xl outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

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
 * Lets the owner set or fix every part of the look, in four tabs: Shape,
 * Coat, Face and Extras, each a short group of pills, colours and
 * checkboxes (a breed preset starts the coat). Changes show live on the
 * avatar. `headingRef` lets the onboarding reveal move focus here when
 * it opens the editor.
 */
export function TraitEditor({
  species,
  traits,
  onChange,
  id,
  headingRef,
  initialGroup = "shape",
  focusTarget = null,
  hideHeading = false,
}: {
  species: Species;
  traits: AvatarTraits;
  onChange: (traits: AvatarTraits) => void;
  id?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  initialGroup?: TraitGroup;
  focusTarget?: TraitFocusRequest | null;
  /** Read out but not shown, where the screen's own title says it. */
  hideHeading?: boolean;
}) {
  const heading = useId();
  const lambing = useLambing() !== null;
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const [group, setGroup] = useState<TraitGroup>(
    focusTarget?.group ?? initialGroup,
  );
  const [handledNonce, setHandledNonce] = useState<number | null>(
    focusTarget ? focusTarget.nonce : null,
  );
  if (focusTarget && focusTarget.nonce !== handledNonce) {
    setGroup(focusTarget.group);
    setHandledNonce(focusTarget.nonce);
  }

  useEffect(() => {
    if (!focusTarget) return;
    const root = sectionRef.current;
    if (!root) return;
    const partEl = focusTarget.part
      ? root.querySelector<HTMLElement>(
          `[data-trait-part="${focusTarget.part}"]`,
        )
      : null;
    const target = partEl ?? root.querySelector<HTMLElement>("h2");
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView?.({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
    });
  }, [focusTarget, reduceMotion]);

  const slide = useMoodTransition("snappy");
  const appearance = avatarTraitsSchema.parse(traits);
  const set = (changes: Partial<AvatarTraits>) =>
    onChange({ ...appearance, ...changes });
  const skin = appearance.customSkin;

  // One pick-one trait as pills.
  const pills = (
    key: "pattern" | "coatType" | "muzzle" | "tail" | "figure" | "build",
    legend: string,
    options: readonly { value: number; label: string }[],
  ) => (
    <ChoicePills
      legend={legend}
      name={`${heading}-${key}`}
      options={options}
      value={
        options.some(({ value }) => value === appearance[key])
          ? appearance[key]
          : (options[0]?.value ?? null)
      }
      onChange={(value) => set({ [key]: value })}
    />
  );

  const panel = (key: TraitGroup) => ({
    role: "tabpanel" as const,
    id: `${heading}-${key}-panel`,
    "aria-labelledby": `${heading}-${key}-tab`,
    hidden: group !== key,
    className: "flex flex-col gap-6",
  });

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={heading}
      className="flex flex-col gap-5"
    >
      <h2
        ref={headingRef}
        id={heading}
        tabIndex={-1}
        className={cn(
          "outline-hidden",
          hideHeading ? "sr-only" : "type-section text-ink",
        )}
      >
        Adjust the look
      </h2>

      <div
        role="tablist"
        aria-label="Parts of the look"
        className={cn(
          "flex gap-1 rounded-2xl p-1",
          lambing ? "bg-paper" : "bg-ink/6",
        )}
      >
        {TRAIT_GROUPS.map(({ key, label }) => {
          const current = key === group;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`${heading}-${key}-tab`}
              aria-selected={current}
              aria-controls={`${heading}-${key}-panel`}
              onClick={() => setGroup(key)}
              className={cn(
                "relative flex h-10 flex-1 items-center justify-center rounded-xl px-2 text-[15px] outline-hidden transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                // The new look's tabs match its segmented choices.
                lambing ? "font-heading font-semibold" : "font-bold",
                current
                  ? lambing
                    ? "text-ink"
                    : "text-ube-ink"
                  : "text-muted hover:text-ink",
              )}
            >
              {current && (
                <motion.span
                  layoutId={`${heading}-tab`}
                  transition={slide}
                  aria-hidden
                  className={cn(
                    "absolute inset-0 rounded-xl bg-snow",
                    lambing
                      ? "shadow-[0_2px_6px_-2px_rgb(43_40_64/0.25)]"
                      : "shadow-card",
                  )}
                />
              )}
              <span className="relative">{label}</span>
            </button>
          );
        })}
      </div>

      <div {...panel("shape")}>
        {pills("figure", "Figure", FIGURE_OPTIONS)}
        <div data-trait-part="build" tabIndex={-1} className={PART_FOCUS}>
          {pills("build", "Size", BUILD_OPTIONS)}
        </div>
        <div data-trait-part="ears" tabIndex={-1} className={PART_FOCUS}>
          <ChoicePills
            legend="Ears"
            name={`${heading}-ears`}
            options={EAR_OPTIONS[species]}
            value={appearance.ears}
            onChange={(ears) => set({ ears })}
          />
        </div>
        <div data-trait-part="tail" tabIndex={-1} className={PART_FOCUS}>
          {pills("tail", "Tail", TAIL_OPTIONS[species])}
        </div>
      </div>

      <div {...panel("coat")}>
        <label className="flex flex-col">
          <span className={FIELD_LABEL}>Breed preset</span>
          <select
            className={lambing ? LAMBING_FIELD : FIELD}
            value=""
            onChange={(event) => {
              const preset = getAvatarPreset(species, event.target.value);
              if (preset) onChange(preset);
            }}
          >
            <option value="">Start from a breed</option>
            {avatarPresetNames(species).map((breed) => (
              <option key={breed}>{breed}</option>
            ))}
          </select>
        </label>
        <div data-trait-part="pattern" tabIndex={-1} className={PART_FOCUS}>
          {pills("pattern", "Coat pattern", PATTERN_OPTIONS[species])}
        </div>
        {pills("coatType", "Coat texture", COAT_TYPE_OPTIONS[species])}
        <fieldset
          data-trait-part="coatColor"
          tabIndex={-1}
          className={cn("flex flex-col gap-4", PART_FOCUS)}
        >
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
        </fieldset>
      </div>

      <div {...panel("face")}>
        {pills("muzzle", "Muzzle", MUZZLE_OPTIONS[species])}
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 font-extrabold">Eyes</legend>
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
        <fieldset className="flex flex-wrap gap-x-5">
          <legend className="mb-1 font-extrabold">Markings</legend>
          {AVATAR_MARKINGS.map((marking) => (
            <label key={marking} className={CHECK}>
              <input
                type="checkbox"
                className={BOX}
                checked={appearance.markings.includes(marking)}
                onChange={(event) =>
                  set({
                    markings: event.target.checked
                      ? [...appearance.markings, marking]
                      : appearance.markings.filter(
                          (value) => value !== marking,
                        ),
                  })
                }
              />
              {MARKING_LABELS[species][marking]}
            </label>
          ))}
        </fieldset>
      </div>

      <div {...panel("extras")}>
        <fieldset className="flex flex-wrap gap-x-5">
          <legend className="mb-1 font-extrabold">Accessories</legend>
          {(
            [
              ["bandana", "Bandana"],
              ["recoveryCone", "Recovery cone"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className={CHECK}>
              <input
                type="checkbox"
                className={BOX}
                checked={skin[key]}
                onChange={(event) =>
                  set({ customSkin: { ...skin, [key]: event.target.checked } })
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        <ChoicePills
          legend="Collar charm"
          name={`${heading}-charm`}
          options={CHARM_OPTIONS[species]}
          value={skin.charm}
          onChange={(charm) => set({ customSkin: { ...skin, charm } })}
        />
      </div>
    </section>
  );
}
