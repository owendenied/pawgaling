"use client";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { Button } from "@/components/ui/button";
import { ChoicePills } from "@/components/ui/choice-pills";
import {
  BODY_REGION_LABELS,
  BODY_REGIONS,
  type BodyRegion,
} from "@/lib/types/body-regions";

const OPTIONS = [
  ...BODY_REGIONS.map((region) => ({
    value: region as string,
    label: BODY_REGION_LABELS[region],
  })),
  { value: "unsure", label: "Not sure" },
];

/** Tap-to-point: on the avatar, or from a list that works with any input. */
export function WhereStep({
  petState,
  region,
  onRegion,
  onBack,
  onContinue,
}: {
  petState: PetStateInput;
  region: BodyRegion | null;
  onRegion: (region: BodyRegion | null) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted">
        Tap the spot on {petState.pet.name}, or pick it from the list.
      </p>
      <LivePetAvatar
        {...petState}
        onRegionTap={onRegion}
        selectedRegion={region}
        className="mx-auto max-w-sm"
      />
      <p aria-live="polite" className="text-center text-lg font-extrabold">
        {region ? BODY_REGION_LABELS[region] : "Nothing picked yet"}
      </p>
      <ChoicePills
        legend="Where does it hurt?"
        name="region"
        options={OPTIONS}
        value={region ?? "unsure"}
        onChange={(value) =>
          onRegion(value === "unsure" ? null : (value as BodyRegion))
        }
      />
      <div className="flex gap-3">
        <Button size="lg" variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button size="lg" className="flex-1" onClick={onContinue}>
          Check {petState.pet.name}
        </Button>
      </div>
    </div>
  );
}
