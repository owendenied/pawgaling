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

import { ExamBody3D } from "./exam-body-3d";

const OPTIONS = [
  ...BODY_REGIONS.map((region) => ({
    value: region as string,
    label: BODY_REGION_LABELS[region],
  })),
  { value: "unsure", label: "Not sure" },
];

/**
 * Tap-to-point on the pet (interactive 3D exam body when WebGL and motion
 * allow, falling back to the 2D drawn pet), with the same areas as radio
 * chips underneath (the accessible way in, wired to the same handler).
 * "Not sure" is a real answer, so it starts picked.
 */
export function WhereStep({
  petState,
  region,
  pastRegions = [],
  onRegion,
}: {
  petState: PetStateInput;
  region: BodyRegion | null;
  pastRegions?: readonly BodyRegion[];
  onRegion: (region: BodyRegion | null) => void;
}) {
  const picked = region ?? "unsure";

  return (
    <div className="flex flex-col gap-5">
      <ExamBody3D
        species={petState.pet.species}
        petName={petState.pet.name}
        selectedRegion={region}
        pastRegions={pastRegions}
        onRegionTap={onRegion}
        fallback={
          <LivePetAvatar
            {...petState}
            stage
            onRegionTap={onRegion}
            selectedRegion={region}
            className="mx-auto w-full"
          />
        }
      />

      <p aria-live="polite" className="sr-only">
        {region ? `Picked: ${BODY_REGION_LABELS[region]}` : "Not sure"}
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
