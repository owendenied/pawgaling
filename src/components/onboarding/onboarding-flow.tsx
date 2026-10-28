"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { recordConsent } from "@/app/(onboarding)/onboarding/actions";
import { EMPTY_PET_DETAILS, type PetDetailsForm } from "@/lib/pets/details";

import { ConsentStep } from "./consent-step";
import { DetailsStep } from "./details-step";
import { PhotoStep, type PetDraft } from "./photo-step";
import { RevealStep } from "./reveal-step";

const STEPS = ["consent", "photo", "details", "reveal"] as const;
type Step = (typeof STEPS)[number];

/**
 * Onboarding: consent, the pet's name and photo, its details, then the
 * avatar reveal. A signed-in owner's consent is saved before anything
 * else, and owners who already agreed to this version skip that step. In
 * the demo nothing is saved.
 */
export function OnboardingFlow({
  saving,
  consented,
}: {
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** True when the owner already agreed to the current consent version. */
  consented: boolean;
}) {
  const [step, setStep] = useState<Step>(consented ? "photo" : "consent");
  const steps: readonly Step[] = consented
    ? STEPS.filter((s) => s !== "consent")
    : STEPS;
  const [draft, setDraft] = useState<PetDraft>({
    name: "",
    species: null,
    photoUrl: null,
  });
  const [details, setDetails] = useState<PetDetailsForm>(EMPTY_PET_DETAILS);
  // The photo's object URL, freed when it's replaced or onboarding ends.
  const photoUrl = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    },
    [],
  );

  function setPhoto(photo: Blob) {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    const url = URL.createObjectURL(photo);
    photoUrl.current = url;
    setDraft((current) => ({ ...current, photoUrl: url }));
  }

  async function agree(): Promise<boolean> {
    if (saving && !(await recordConsent())) return false;
    setStep("photo");
    return true;
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-2 border-border bg-cream px-4 py-3">
        <Link href="/" className="text-xl font-extrabold text-ube">
          Pawgaling
        </Link>
        <p className="text-sm font-extrabold text-muted-foreground">
          Step {steps.indexOf(step) + 1} of {steps.length}
        </p>
      </header>
      <main className="flex flex-1 flex-col">
        {step === "consent" && <ConsentStep onAgree={agree} />}
        {step === "photo" && (
          <PhotoStep
            draft={draft}
            onChange={(changes) =>
              setDraft((current) => ({ ...current, ...changes }))
            }
            onPhoto={setPhoto}
            onBack={consented ? undefined : () => setStep("consent")}
            onContinue={() => setStep("details")}
          />
        )}
        {step === "details" && draft.species && (
          <DetailsStep
            name={draft.name.trim()}
            species={draft.species}
            details={details}
            onChange={(changes) =>
              setDetails((current) => ({ ...current, ...changes }))
            }
            onBack={() => setStep("photo")}
            onContinue={() => setStep("reveal")}
          />
        )}
        {step === "reveal" && draft.species && draft.photoUrl && (
          <RevealStep
            name={draft.name.trim()}
            species={draft.species}
            photoUrl={draft.photoUrl}
            onBack={() => setStep("details")}
            onChoosePhoto={() => setStep("photo")}
          />
        )}
      </main>
    </>
  );
}
