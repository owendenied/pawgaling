import { parseHex } from "@/components/avatar/parts/coat";
import {
  BUILD_OPTIONS,
  COAT_SWATCHES,
  EAR_OPTIONS,
  PATTERN_OPTIONS,
  TAIL_OPTIONS,
} from "@/components/avatar/trait-options";
import { AVATAR_MOODS } from "@/components/avatar/types";
import { BRAND_COLORS } from "@/lib/design/brand-colors";
import type { Species } from "@/lib/types/common";
import {
  AVATAR_COAT_TYPES,
  AVATAR_PATTERNS,
  avatarTraitsSchema,
  type AvatarTraits,
} from "@/lib/types/pet";

/**
 * The ordered beats of the onboarding twin reveal: the body silhouette
 * arrives first, then coat colours/pattern paint in, ears snap on, tail
 * attaches, and finally the pet switches to happy and wags/celebrates.
 */
export const TWIN_REVEAL_STAGES = [
  "body",
  "coat",
  "ears",
  "tail",
  "wag",
] as const;

export type TwinRevealStage = (typeof TWIN_REVEAL_STAGES)[number];

/** Duration of each assembly beat in milliseconds. */
export const TWIN_STAGE_MS = 280;

/** Short status captions shown while each part locks into place. */
export const TWIN_STAGE_LABELS: Record<TwinRevealStage, string> = {
  body: "Shaping body",
  coat: "Painting coat",
  ears: "Setting ears",
  tail: "Adding tail",
  wag: "Ready to meet you",
};

/** Tabs available in `TraitEditor`. */
export type TraitEditorGroup = "shape" | "coat" | "face" | "extras";

/** Specific controls a found-trait pill can open inside `TraitEditor`. */
export type TraitEditorPart =
  "build" | "ears" | "tail" | "coatColor" | "pattern";

export interface FoundTraitPill {
  id: TraitEditorPart;
  label: string;
  group: TraitEditorGroup;
  part: TraitEditorPart;
  /** The assembly beat that reveals this pill alongside the avatar part. */
  stage: Exclude<TwinRevealStage, "wag">;
  /** Pet coat hex colour for the tiny swatch dot on coat-colour pills. */
  swatch?: string;
}

/**
 * Returns the numeric index of a reveal stage for ordering comparisons.
 *
 * @param stage - One of the five twin reveal stages.
 * @returns Zero-based stage index (0–4).
 */
export function stageIndex(stage: TwinRevealStage): number {
  return TWIN_REVEAL_STAGES.indexOf(stage);
}

/**
 * Builds the progressive `AvatarTraits` snapshot for a single reveal stage.
 * Passing each stage's traits to `<PetAvatar />` updates the bound Rive
 * view-model properties (`figure`/`build`, `coat`/`pattern`, `ears`, `tail`)
 * in sequence from the app without republishing `.riv` scenes.
 *
 * @param target - Final traits detected from the photo.
 * @param stage - Current reveal stage.
 * @returns The traits to render at that beat.
 */
export function traitsForRevealStage(
  target: AvatarTraits,
  stage: TwinRevealStage,
): AvatarTraits {
  const resolved = avatarTraitsSchema.parse(target);
  if (stage === "wag") return resolved;

  const base = {
    coatPrimary: BRAND_COLORS.wall,
    coatSecondary: BRAND_COLORS.muzzle,
    coatTertiary: null,
    pattern: AVATAR_PATTERNS.solid,
    coatType: AVATAR_COAT_TYPES.smooth,
    figure: resolved.figure,
    build: resolved.build,
    muzzle: resolved.muzzle,
    ears: 0,
    tail: 0,
    eyeColorLeft: null,
    eyeColorRight: null,
    markings: [],
    customSkin: {
      bandana: false,
      charm: "none" as const,
      recoveryCone: false,
    },
  };

  if (stage === "body") return base;

  const withCoat = {
    ...base,
    coatPrimary: resolved.coatPrimary,
    coatSecondary: resolved.coatSecondary,
    coatTertiary: resolved.coatTertiary,
    pattern: resolved.pattern,
    coatType: resolved.coatType,
    eyeColorLeft: resolved.eyeColorLeft,
    eyeColorRight: resolved.eyeColorRight,
    markings: resolved.markings,
  };

  if (stage === "coat") return withCoat;

  const withEars = {
    ...withCoat,
    ears: resolved.ears,
  };

  if (stage === "ears") return withEars;

  return {
    ...withEars,
    tail: resolved.tail,
    customSkin: resolved.customSkin,
  };
}

/**
 * Keeps the pet calm while parts assemble, then switches to `happy` on the
 * final `wag` beat so the tail wags and the pet greets the owner.
 *
 * @param stage - Current reveal stage.
 * @returns An `AVATAR_MOODS` number.
 */
export function moodForRevealStage(stage: TwinRevealStage): number {
  return stage === "wag" ? AVATAR_MOODS.happy : AVATAR_MOODS.neutral;
}

/**
 * Maps an arbitrary hex coat colour to the closest named swatch in
 * `COAT_SWATCHES` using RGB distance so trait pills read in plain language.
 *
 * @param hex - Six-digit hex colour string (e.g. `#F3E3C7`).
 * @returns Plain English coat colour name (e.g. `"Cream"`).
 */
export function nearestCoatColorName(hex: string): string {
  const target = parseHex(hex);
  if (!target) return "Warm";

  let closest: (typeof COAT_SWATCHES)[number] = COAT_SWATCHES[0];
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const swatch of COAT_SWATCHES) {
    const rgb = parseHex(swatch.hex);
    if (!rgb) continue;
    const dr = target.r - rgb.r;
    const dg = target.g - rgb.g;
    const db = target.b - rgb.b;
    const distance = dr * dr + dg * dg + db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      closest = swatch;
    }
  }

  return closest.name;
}

function optionLabel(
  options: readonly { value: number; label: string }[],
  value: number,
): string {
  return (
    options.find((item) => item.value === value)?.label ??
    options[0]?.label ??
    ""
  );
}

function formatPartLabel(label: string, suffix: "ears" | "tail"): string {
  if (!label) return "";
  // Avoid redundant phrasing like "Ear-tipped ears" or "Bobtail tail".
  const keyword = suffix === "ears" ? "ear" : "tail";
  return label.toLowerCase().includes(keyword) ? label : `${label} ${suffix}`;
}

/**
 * Turns a pet's detected traits into clickable pills that name what was
 * found ("Cream coat", "Floppy ears", "Curled tail") and jump straight to
 * that part inside `TraitEditor`.
 *
 * @param species - `"dog"` or `"cat"`.
 * @param traits - Confirmed or suggested avatar traits.
 * @returns Up to five pills in display order.
 */
export function describeFoundTraits(
  species: Species,
  traits: AvatarTraits,
): FoundTraitPill[] {
  const resolved = avatarTraitsSchema.parse(traits);
  const pills: FoundTraitPill[] = [
    {
      id: "coatColor",
      label: `${nearestCoatColorName(resolved.coatPrimary)} coat`,
      group: "coat",
      part: "coatColor",
      stage: "coat",
      swatch: resolved.coatPrimary,
    },
  ];

  if (resolved.pattern !== AVATAR_PATTERNS.solid) {
    const patternName = optionLabel(PATTERN_OPTIONS[species], resolved.pattern);
    if (patternName) {
      pills.push({
        id: "pattern",
        label: patternName,
        group: "coat",
        part: "pattern",
        stage: "coat",
      });
    }
  }

  const earsLabel = formatPartLabel(
    optionLabel(EAR_OPTIONS[species], resolved.ears),
    "ears",
  );
  if (earsLabel) {
    pills.push({
      id: "ears",
      label: earsLabel,
      group: "shape",
      part: "ears",
      stage: "ears",
    });
  }

  const tailLabel = formatPartLabel(
    optionLabel(TAIL_OPTIONS[species], resolved.tail),
    "tail",
  );
  if (tailLabel) {
    pills.push({
      id: "tail",
      label: tailLabel,
      group: "shape",
      part: "tail",
      stage: "tail",
    });
  }

  const buildName = optionLabel(BUILD_OPTIONS, resolved.build);
  if (buildName) {
    pills.push({
      id: "build",
      label: `${buildName} build`,
      group: "shape",
      part: "build",
      stage: "body",
    });
  }

  return pills;
}
