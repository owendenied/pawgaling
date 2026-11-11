"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  readPetTraits,
  recordConsent,
  savePet,
  type TraitsReading,
} from "@/app/(onboarding)/onboarding/actions";
import { Wordmark } from "@/components/brand/wordmark";
import { manilaDay } from "@/lib/format/dates";
import { uploadPhoto } from "@/lib/media/upload-media";
import {
  EMPTY_PET_DETAILS,
  petDetailsFromForm,
  type PetDetailsForm,
} from "@/lib/pets/details";
import type { AvatarTraits } from "@/lib/types/pet";

import { ConsentStep } from "./consent-step";
import { DetailsStep } from "./details-step";
import { PhotoStep, type PetDraft } from "./photo-step";
import { RevealStep } from "./reveal-step";

const STEPS = ["consent", "photo", "details", "reveal"] as const;
type Step = (typeof STEPS)[number];

/**
 * Onboarding: consent, the pet's name and photo, its details, then the
 * avatar reveal. For a signed-in owner, consent is saved before anything
 * else (owners who already agreed to this version skip it). An optional
 * photo uploads when requested for suggestions or when the owner saves.
 * In the demo nothing is saved.
 */
export function OnboardingFlow({
  saving,
  consented,
  readingBusy = false,
}: {
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** True when the owner already agreed to the current consent version. */
  consented: boolean;
  /** True when today's photo reading is nearly used up. */
  readingBusy?: boolean;
}) {
  const [step, setStep] = useState<Step>(consented ? "photo" : "consent");
  const steps: readonly Step[] = consented
    ? STEPS.filter((s) => s !== "consent")
    : STEPS;
  const router = useRouter();
  const [draft, setDraft] = useState<PetDraft>({
    name: "",
    species: null,
    photoUrl: null,
    suggestFromPhoto: true,
  });
  const [details, setDetails] = useState<PetDetailsForm>(EMPTY_PET_DETAILS);
  // The photo's object URL, freed when it's replaced or onboarding ends.
  const photoUrl = useRef<string | null>(null);
  const photo = useRef<Blob | null>(null);
  // The upload of the current photo; a failed one is retried on save.
  const upload = useRef<{ photo: Blob; path: Promise<string> } | null>(null);
  const petDetails = draft.species
    ? petDetailsFromForm(details, draft.species, manilaDay(new Date()))
    : null;

  useEffect(
    () => () => {
      if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    },
    [],
  );

  function setPhoto(blob: Blob) {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    const url = URL.createObjectURL(blob);
    photoUrl.current = url;
    photo.current = blob;
    setDraft((current) => ({ ...current, photoUrl: url }));
  }

  function removePhoto() {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    photoUrl.current = null;
    photo.current = null;
    upload.current = null;
    setDraft((current) => ({ ...current, photoUrl: null }));
  }

  function startUpload(blob: Blob): Promise<string> {
    if (upload.current?.photo === blob) return upload.current.path;
    const path = uploadPhoto(blob);
    upload.current = { photo: blob, path };
    path.catch(() => {
      if (upload.current?.path === path) upload.current = null;
    });
    return path;
  }

  async function agree(): Promise<boolean> {
    if (saving && !(await recordConsent())) return false;
    setStep("photo");
    return true;
  }

  // The photo is uploaded first, so the server reads it from storage.
  async function read(): Promise<TraitsReading> {
    if (!draft.species || !petDetails || !photo.current)
      return { status: "error" };
    let photoPath: string | null = null;
    if (saving) {
      try {
        photoPath = await startUpload(photo.current);
      } catch {
        return { status: "error" };
      }
    }
    return readPetTraits({
      photoPath,
      pet: {
        species: draft.species,
        breed: petDetails.breed,
        isMixedBreed: petDetails.isMixedBreed,
        birthDate: petDetails.birthDate,
      },
    });
  }

  async function save(traits: AvatarTraits): Promise<string | null> {
    const name = draft.name.trim();
    if (!draft.species || !petDetails) {
      return "Some details are missing. Go back and check them.";
    }
    let photoPath: string | null = null;
    try {
      if (photo.current) photoPath = await startUpload(photo.current);
    } catch {
      return `We couldn't upload ${name}'s photo. Check your connection and try again.`;
    }
    const result = await savePet({
      name,
      species: draft.species,
      ...petDetails,
      photoPath,
      traits,
    });
    if ("error" in result) return result.error;
    router.push(`/home?pet=${result.petId}`);
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b-2 border-border bg-paper px-4 py-3">
        <Link
          href="/"
          aria-label="pawgaling, home"
          className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <Wordmark className="text-2xl" />
        </Link>
        <p className="text-sm font-extrabold text-muted">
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
            onRemovePhoto={removePhoto}
            readingBusy={readingBusy}
            onBack={consented ? undefined : () => setStep("consent")}
            onContinue={() => {
              setStep("details");
            }}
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
        {step === "reveal" && draft.species && petDetails && (
          <RevealStep
            name={draft.name.trim()}
            species={draft.species}
            breed={petDetails.breed}
            photoUrl={draft.suggestFromPhoto ? draft.photoUrl : null}
            read={read}
            onBack={() => setStep("details")}
            onChoosePhoto={() => setStep("photo")}
            onSave={saving ? save : undefined}
          />
        )}
      </main>
    </>
  );
}
