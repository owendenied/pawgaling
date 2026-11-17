"use client";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { CHIP, CHIP_IDLE } from "@/components/ui/chip";
import {
  BODY_REGION_LABELS,
  BODY_REGIONS,
  type BodyRegion,
} from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

const OPTIONS = [
  ...BODY_REGIONS.map((region) => ({
    value: region as string,
    label: BODY_REGION_LABELS[region],
  })),
  { value: "unsure", label: "Not sure" },
];

/**
 * Tap-to-point on the avatar, with the regions as chips beneath it. The
 * chips are native radios, so they stay the way to choose with a
 * keyboard or screen reader; a tap on the avatar picks the same chip,
 * through the same handler. Where the browser can, the avatar is the 3D
 * pet, which the owner can turn to reach the region they mean.
 */
export function WhereStep({
  petState,
  region,
  onRegion,
}: {
  petState: PetStateInput;
  region: BodyRegion | null;
  onRegion: (region: BodyRegion | null) => void;
}) {
  const picked = region ?? "unsure";
  return (
    <div className="flex flex-col gap-6">
      <LivePetAvatar
        {...petState}
        stage
        onRegionTap={onRegion}
        selectedRegion={region}
        className="mx-auto w-full max-w-72 md:max-w-80"
      />
      <p aria-live="polite" className="sr-only">
        {region
          ? `Picked: ${BODY_REGION_LABELS[region]}`
          : "Nothing picked yet"}
      </p>
      <fieldset>
        <legend className="sr-only">Where does it hurt?</legend>
        <div className="flex flex-wrap justify-center gap-2.5">
          {OPTIONS.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="region"
                value={option.value}
                checked={picked === option.value}
                onChange={() =>
                  onRegion(
                    option.value === "unsure"
                      ? null
                      : (option.value as BodyRegion),
                  )
                }
                className="peer sr-only"
              />
              <span
                className={cn(
                  CHIP,
                  CHIP_IDLE,
                  "peer-checked:border-ube peer-checked:bg-ube-tint peer-checked:text-ube-ink peer-checked:[--edge:var(--color-ube)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ube peer-focus-visible:outline-solid",
                )}
              >
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
