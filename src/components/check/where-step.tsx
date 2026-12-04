"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { FlowStage } from "@/components/lambing/flow-stage";
import { useLambing } from "@/components/lambing/look-context";
import { useWide } from "@/components/lambing/use-wide";
import { CHIP, CHIP_IDLE } from "@/components/ui/chip";
import {
  BODY_REGION_LABELS,
  BODY_REGIONS,
  type BodyRegion,
} from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import { ExamBody3D } from "./exam-body-3d";
import { EXAM_MODEL_CONFIG } from "./exam-body-3d-helpers";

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
  const lambing = useLambing() !== null;
  const wide = useWide();
  const [show3D, setShow3D] = useState(false);

  if (lambing) {
    const { name, species } = petState.pet;
    const credit = EXAM_MODEL_CONFIG[species];
    const creditLine = (
      <>
        3D model: &ldquo;{credit.creditTitle}&rdquo; by {credit.creditAuthor}{" "}
        (CC-BY 4.0)
      </>
    );
    const exam = (
      <ExamBody3D
        layout="open"
        species={species}
        petName={name}
        selectedRegion={region}
        pastRegions={pastRegions}
        onRegionTap={onRegion}
        onShow3D={setShow3D}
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
    );
    return (
      // The intro sits right under the question, as on every new-look step.
      <div className="-mt-4 flex flex-col">
        <p className="text-[16px] leading-[1.55] text-ink-soft">
          {show3D
            ? `Drag to turn ${name}, tap where it hurts, or pick below.`
            : `Tap ${name}, or pick below.`}
        </p>
        {/* The body is drawn once: on the stage on desktop, in the column
            on phones (a WebGL canvas can't be in both). */}
        {wide ? (
          <FlowStage inline={false}>
            <div className="absolute inset-x-0 top-[84px] bottom-0">{exam}</div>
            {show3D && (
              <p className="absolute inset-x-0 bottom-7 text-center text-[12px] font-bold text-muted">
                {creditLine}
              </p>
            )}
          </FlowStage>
        ) : (
          <div className="relative -mx-5 mt-4 h-[360px]">{exam}</div>
        )}

        <p
          aria-live="polite"
          className="mt-[18px] font-heading text-[17px] font-semibold text-ink"
        >
          Picked:{" "}
          <span className="text-ube-ink">
            {region ? BODY_REGION_LABELS[region] : "Not sure"}
          </span>
        </p>
        <fieldset className="mt-3">
          <legend className="sr-only">Where does it hurt?</legend>
          <div className="flex flex-wrap gap-2">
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
                <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-snow px-4 text-[15px] font-extrabold whitespace-nowrap text-ink shadow-[inset_0_0_0_1.5px_var(--color-paper-line)] peer-checked:bg-ube-tint peer-checked:text-ube-ink peer-checked:shadow-[inset_0_0_0_2px_var(--color-ube)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ube peer-focus-visible:outline-solid [&>svg]:hidden peer-checked:[&>svg]:block">
                  <Check aria-hidden className="size-4" strokeWidth={3} />
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {show3D && pastRegions.length > 0 && (
          <p className="mt-4 flex items-center gap-2.5 text-[14px] font-bold text-muted">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-full bg-mango shadow-[0_0_0_4px_var(--color-mango-tint)]"
            />
            Glowing {pastRegions.length === 1 ? "area marks" : "areas mark"} an
            earlier check:{" "}
            {pastRegions.map((item) => BODY_REGION_LABELS[item]).join(", ")}
          </p>
        )}
        {show3D && !wide && (
          <p className="mt-2.5 text-[12px] font-bold text-muted">
            {creditLine}
          </p>
        )}
      </div>
    );
  }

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
