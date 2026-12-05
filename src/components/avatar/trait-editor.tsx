"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { useEffect, useId, useRef, useState, type Ref } from "react";

import { useMoodTransition } from "@/components/design/screen-mood";
import { ChoicePills } from "@/components/ui/choice-pills";
import { FIELD, FIELD_LABEL } from "@/components/ui/field";
import { avatarPresetNames, getAvatarPreset } from "@/lib/pets/avatar-presets";
import type { Species } from "@/lib/types/common";
import {
  AVATAR_MARKINGS,
  AVATAR_PATTERNS,
  avatarTraitsSchema,
  type AvatarTraits,
} from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { ColorPicker, type Swatch } from "./color-picker";
import {
  BANDANA_SWATCHES,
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
const RESET_BTN =
  "rounded-md px-1.5 py-0.5 text-sm font-bold text-ube-ink underline-offset-4 outline-hidden hover:underline focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

const DEFAULT_EYE_HEX = "#4F2822";
const DEFAULT_ACCENT_HEX = "#C4814D";
const DEFAULT_BANDANA_HEX = "#7A4FF0";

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
  emptyLabel,
  hint,
  swatches = COAT_SWATCHES,
  open,
  onOpenChange,
  onChange,
  onReset,
}: {
  label: string;
  value: string | null;
  fallback?: string;
  emptyLabel?: string;
  hint?: string;
  swatches?: readonly Swatch[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
  onReset?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex items-center gap-2">
        <span className="font-extrabold" aria-hidden>
          {label}
        </span>
        {onReset && value !== null && (
          <button type="button" onClick={onReset} className={RESET_BTN}>
            Reset
          </button>
        )}
      </div>
      <ColorPicker
        label={label}
        value={value ?? fallback ?? swatches[0].hex}
        emptyLabel={value === null ? emptyLabel : undefined}
        swatches={swatches}
        open={open}
        onOpenChange={onOpenChange}
        onChange={onChange}
      />
      {hint && <p className="text-xs font-semibold text-muted">{hint}</p>}
    </div>
  );
}

function hasOddEyes(traits: ReturnType<typeof avatarTraitsSchema.parse>) {
  return (
    traits.eyeColorRight !== null &&
    traits.eyeColorLeft !== null &&
    traits.eyeColorLeft.toUpperCase() !== traits.eyeColorRight.toUpperCase()
  );
}

/**
 * Lets the owner set or fix every part of the look, with a quick breed
 * preset at the top and four focused tabs: Shape, Coat, Face and Extras.
 * Changes show live on the avatar. `headingRef` lets the onboarding reveal
 * move focus here when it opens the editor.
 */
export function TraitEditor({
  species,
  traits,
  onChange,
  id,
  headingRef,
  initialGroup = "shape",
  focusTarget = null,
}: {
  species: Species;
  traits: AvatarTraits;
  onChange: (traits: AvatarTraits) => void;
  id?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  initialGroup?: TraitGroup;
  focusTarget?: TraitFocusRequest | null;
}) {
  const heading = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const appearance = avatarTraitsSchema.parse(traits);

  const [group, setGroup] = useState<TraitGroup>(
    focusTarget?.group ?? initialGroup,
  );
  const [handledNonce, setHandledNonce] = useState<number | null>(
    focusTarget ? focusTarget.nonce : null,
  );
  const [selectedBreed, setSelectedBreed] = useState("");
  const [lastSpecies, setLastSpecies] = useState(species);
  const [openPicker, setOpenPicker] = useState<string | null>(null);
  const [oddEyed, setOddEyed] = useState(() => hasOddEyes(appearance));

  if (species !== lastSpecies) {
    setLastSpecies(species);
    setSelectedBreed("");
    setOpenPicker(null);
  }
  if (focusTarget && focusTarget.nonce !== handledNonce) {
    setGroup(focusTarget.group);
    setHandledNonce(focusTarget.nonce);
    setOpenPicker(null);
  }
  // If traits loaded with two different eye colors (e.g. from a photo or
  // preset like Turkish Van), show both eye pickers automatically.
  if (hasOddEyes(appearance) && !oddEyed) {
    setOddEyed(true);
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
  const set = (changes: Partial<AvatarTraits>) =>
    onChange({ ...appearance, ...changes });
  const skin = appearance.customSkin;
  const isSolid = appearance.pattern === AVATAR_PATTERNS.solid;
  const eyeShared = appearance.eyeColorLeft ?? appearance.eyeColorRight;

  const pickerProps = (key: string) => ({
    open: openPicker === key,
    onOpenChange: (next: boolean) => setOpenPicker(next ? key : null),
  });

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
        className="type-section text-ink outline-hidden"
      >
        Adjust the look
      </h2>

      {/* Breed preset updates Shape, Coat and Face together, so it sits above
          the tabs rather than hidden inside one of them. */}
      <label className="flex flex-col">
        <span className={FIELD_LABEL}>Breed preset</span>
        <select
          className={FIELD}
          value={selectedBreed}
          onChange={(event) => {
            const breed = event.target.value;
            setSelectedBreed(breed);
            const preset = getAvatarPreset(species, breed);
            if (preset) {
              const next = avatarTraitsSchema.parse({
                ...preset,
                customSkin: appearance.customSkin,
              });
              setOddEyed(hasOddEyes(next));
              setOpenPicker(null);
              onChange(next);
            }
          }}
        >
          <option value="">Start from a breed…</option>
          {avatarPresetNames(species).map((breed) => (
            <option key={breed} value={breed}>
              {breed}
            </option>
          ))}
        </select>
      </label>

      <div
        role="tablist"
        aria-label="Parts of the look"
        className="flex gap-1 rounded-2xl bg-ink/6 p-1"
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
              onClick={() => {
                setGroup(key);
                setOpenPicker(null);
              }}
              className={cn(
                "relative flex h-10 flex-1 items-center justify-center rounded-xl px-2 text-[15px] font-bold outline-hidden transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                current ? "text-ube-ink" : "text-muted hover:text-ink",
              )}
            >
              {current && (
                <motion.span
                  layoutId={`${heading}-tab`}
                  transition={slide}
                  aria-hidden
                  className="absolute inset-0 rounded-xl bg-snow shadow-card"
                />
              )}
              <span className="relative">{label}</span>
            </button>
          );
        })}
      </div>

      <div {...panel("shape")}>
        {pills("figure", "Body shape", FIGURE_OPTIONS)}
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
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
            <ColorField
              label="Main coat"
              value={appearance.coatPrimary}
              {...pickerProps("coatPrimary")}
              onChange={(coatPrimary) => set({ coatPrimary })}
            />
            <ColorField
              label="Second coat"
              value={appearance.coatSecondary}
              hint={
                isSolid ? "Pick a coat pattern above to see this." : undefined
              }
              {...pickerProps("coatSecondary")}
              onChange={(coatSecondary) => set({ coatSecondary })}
            />
            <ColorField
              label="Accent"
              value={appearance.coatTertiary}
              fallback={DEFAULT_ACCENT_HEX}
              emptyLabel="Auto"
              hint="3-color patterns, markings & bandana."
              {...pickerProps("coatTertiary")}
              onChange={(coatTertiary) => set({ coatTertiary })}
              onReset={() => set({ coatTertiary: null })}
            />
          </div>
        </fieldset>
      </div>

      <div {...panel("face")}>
        {pills("muzzle", "Muzzle", MUZZLE_OPTIONS[species])}
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-extrabold">Eyes</legend>
          {oddEyed ? (
            <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
              <ColorField
                label="Left eye"
                value={appearance.eyeColorLeft}
                fallback={DEFAULT_EYE_HEX}
                emptyLabel="Default"
                swatches={EYE_SWATCHES}
                {...pickerProps("eyeLeft")}
                onChange={(eyeColorLeft) => set({ eyeColorLeft })}
                onReset={() => set({ eyeColorLeft: null })}
              />
              <ColorField
                label="Right eye"
                value={appearance.eyeColorRight}
                fallback={appearance.eyeColorLeft ?? DEFAULT_EYE_HEX}
                emptyLabel="Default"
                swatches={EYE_SWATCHES}
                {...pickerProps("eyeRight")}
                onChange={(eyeColorRight) => set({ eyeColorRight })}
                onReset={() => set({ eyeColorRight: null })}
              />
            </div>
          ) : (
            <ColorField
              label="Eye color"
              value={eyeShared}
              fallback={DEFAULT_EYE_HEX}
              emptyLabel="Default"
              swatches={EYE_SWATCHES}
              {...pickerProps("eyeBoth")}
              onChange={(hex) => set({ eyeColorLeft: hex, eyeColorRight: hex })}
              onReset={() => set({ eyeColorLeft: null, eyeColorRight: null })}
            />
          )}
          <label className="flex min-h-9 items-center gap-2.5 text-[15px] font-semibold text-ink">
            <input
              type="checkbox"
              className={BOX}
              checked={oddEyed}
              onChange={(event) => {
                const nextOdd = event.target.checked;
                setOddEyed(nextOdd);
                setOpenPicker(null);
                if (!nextOdd) {
                  set({ eyeColorRight: appearance.eyeColorLeft });
                } else if (
                  appearance.eyeColorLeft === null &&
                  appearance.eyeColorRight === null
                ) {
                  set({
                    eyeColorLeft: DEFAULT_EYE_HEX,
                    eyeColorRight: DEFAULT_EYE_HEX,
                  });
                }
              }}
            />
            Different eye colors (odd-eyed)
          </label>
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
        {skin.bandana && (
          <ColorField
            label="Bandana color"
            value={appearance.coatTertiary}
            fallback={DEFAULT_BANDANA_HEX}
            emptyLabel="Ube"
            swatches={BANDANA_SWATCHES}
            {...pickerProps("bandanaColor")}
            onChange={(coatTertiary) => set({ coatTertiary })}
            onReset={() => set({ coatTertiary: null })}
          />
        )}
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
