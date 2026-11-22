"use client";

import { useState } from "react";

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

type ExamAngle = "front" | "side";

/**
 * Tap-to-point on the avatar, with Front / Side angle switching and synced
 * accessible region chips underneath. Ready to swap directly onto the
 * `ExamPet` Rive artboard's Front and Side views.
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
  const [angle, setAngle] = useState<ExamAngle>("front");
  const picked = region ?? "unsure";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center rounded-card border-2 border-line bg-cloud/60 p-5">
        {/* Front / Side exam angle switcher */}
        <div
          role="group"
          aria-label="Pet exam angle"
          className="mb-4 inline-flex rounded-2xl border-2 border-line bg-snow p-1"
        >
          {(["front", "side"] as const).map((view) => {
            const active = angle === view;
            return (
              <button
                key={view}
                type="button"
                aria-pressed={active}
                onClick={() => setAngle(view)}
                className={cn(
                  "rounded-xl px-4 py-1.5 text-xs font-extrabold tracking-[0.06em] uppercase outline-hidden transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                  active
                    ? "bg-sky-tint text-sky-ink"
                    : "text-muted hover:text-ink",
                )}
              >
                {view === "front" ? "Front view" : "Side view"}
              </button>
            );
          })}
        </div>

        <div
          key={angle}
          data-exam-angle={angle}
          className={cn(
            "w-full max-w-72 transition-transform duration-200 ease-out-strong md:max-w-80 reduce-motion:transition-none",
            angle === "side" && "-scale-x-100",
          )}
        >
          <LivePetAvatar
            {...petState}
            stage
            onRegionTap={onRegion}
            selectedRegion={region}
            className="mx-auto w-full"
          />
        </div>

        <p className="mt-2 text-xs font-bold text-muted">
          {region
            ? `Selected area: ${BODY_REGION_LABELS[region]}`
            : `Tap on ${petState.pet.name} or pick an area below`}
        </p>
      </div>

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
