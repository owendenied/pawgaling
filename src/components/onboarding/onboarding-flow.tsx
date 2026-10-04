"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ConsentStep } from "./consent-step";
import { PhotoStep, type PetDraft } from "./photo-step";
import { RevealStep } from "./reveal-step";

const STEPS = ["consent", "photo", "reveal"] as const;
type Step = (typeof STEPS)[number];

/**
 * Onboarding: consent, then the pet's name and photo, then the avatar
 * reveal. Runs on mock data until accounts and storage are connected.
 */
export function OnboardingFlow() {
  const [step, setStep] = useState<Step>("consent");
  const [draft, setDraft] = useState<PetDraft>({
    name: "",
    species: null,
    photoUrl: null,
  });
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

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-2 border-border bg-cream px-4 py-3">
        <Link href="/" className="text-xl font-extrabold text-ube">
          Pawgaling
        </Link>
        <p className="text-sm font-extrabold text-muted-foreground">
          Step {STEPS.indexOf(step) + 1} of {STEPS.length}
        </p>
      </header>
      <main className="flex flex-1 flex-col">
        {step === "consent" && <ConsentStep onAgree={() => setStep("photo")} />}
        {step === "photo" && (
          <PhotoStep
            draft={draft}
            onChange={(changes) =>
              setDraft((current) => ({ ...current, ...changes }))
            }
            onPhoto={setPhoto}
            onBack={() => setStep("consent")}
            onContinue={() => setStep("reveal")}
          />
        )}
        {step === "reveal" && draft.species && draft.photoUrl && (
          <RevealStep
            name={draft.name.trim()}
            species={draft.species}
            photoUrl={draft.photoUrl}
            onBack={() => setStep("photo")}
          />
        )}
      </main>
    </>
  );
}
