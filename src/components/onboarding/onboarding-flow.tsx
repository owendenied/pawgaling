"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  readPetTraits,
  recordConsent,
  savePet,
  type TraitsReading,
} from "@/app/(onboarding)/onboarding/actions";
import { FlowShell } from "@/components/shell/flow-shell";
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
import { NameStep } from "./name-step";
import { PhotoStep, type PetDraft } from "./photo-step";
import { RevealStep } from "./reveal-step";
import { FooterSlotProvider } from "./step-footer";

const STEPS = ["role", "data", "name", "photo", "details", "reveal"] as const;
type Step = (typeof STEPS)[number];
const CONSENT_STEPS: readonly Step[] = ["role", "data"];

/**
 * Onboarding, one small thing per screen inside the flow shell: what
 * Pawgaling is, what happens to data (the two consent screens), the pet's
 * name and species, a photo, its details, then the avatar reveal. For a
 * signed-in owner, consent is saved before anything else (owners who
 * already agreed to this version skip it), the photo uploads in the
 * background while they fill in the details, and the pet is saved once
 * they confirm the avatar. In the demo nothing is saved.
 *
 * One FlowShell stays mounted for every step, so the progress bar slides
 * between them; each step hands its buttons to the shell's footer.
 */
export function OnboardingFlow({
  saving,
  consented,
  readingBusy = false,
  closeHref,
}: {
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
  /** True when the owner already agreed to the current consent version. */
  consented: boolean;
  /** True when today's photo reading is nearly used up. */
  readingBusy?: boolean;
  /** Where closing goes: Home when there are pets already, else the start. */
  closeHref: string;
}) {
  const steps: readonly Step[] = consented
    ? STEPS.filter((s) => !CONSENT_STEPS.includes(s))
    : STEPS;
  const [step, setStep] = useState<Step>(steps[0]);
  // The first screen doesn't grab focus on load; every later one moves
  // focus to its heading.
  const [moved, setMoved] = useState(false);
  // True once the avatar is on screen, so the bar fills up.
  const [revealed, setRevealed] = useState(false);
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);
  const router = useRouter();
  const [draft, setDraft] = useState<PetDraft>({
    name: "",
    species: null,
    photoUrl: null,
  });
  const [details, setDetails] = useState<PetDetailsForm>(EMPTY_PET_DETAILS);
  // The photo's object URL, freed when it's replaced or onboarding ends.
  const photoUrl = useRef<string | null>(null);
  const photo = useRef<Blob | null>(null);
  // The upload of the current photo; a failed one is retried on save.
  const upload = useRef<{ photo: Blob; path: Promise<string> } | null>(null);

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

  function startUpload(blob: Blob): Promise<string> {
    if (upload.current?.photo === blob) return upload.current.path;
    const path = uploadPhoto(blob);
    upload.current = { photo: blob, path };
    path.catch(() => {
      if (upload.current?.path === path) upload.current = null;
    });
    return path;
  }

  function go(next: Step) {
    setMoved(true);
    setRevealed(false);
    setStep(next);
  }

  async function agree(): Promise<boolean> {
    if (saving && !(await recordConsent())) return false;
    go("name");
    return true;
  }

  // The photo is uploaded first, so the server reads it from storage.
  async function read(): Promise<TraitsReading> {
    const pet = draft.species
      ? petDetailsFromForm(details, draft.species, manilaDay(new Date()))
      : null;
    if (!draft.species || !pet) return { status: "error" };
    let photoPath: string | null = null;
    if (saving && photo.current) {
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
        breed: pet.breed,
        isMixedBreed: pet.isMixedBreed,
        birthDate: pet.birthDate,
      },
    });
  }

  async function save(traits: AvatarTraits): Promise<string | null> {
    const name = draft.name.trim();
    const pet = draft.species
      ? petDetailsFromForm(details, draft.species, manilaDay(new Date()))
      : null;
    if (!draft.species || !pet || !photo.current) {
      return "Some details are missing. Go back and check them.";
    }
    let photoPath: string;
    try {
      photoPath = await startUpload(photo.current);
    } catch {
      return `We couldn't upload ${name}'s photo. Check your connection and try again.`;
    }
    const result = await savePet({
      name,
      species: draft.species,
      ...pet,
      photoPath,
      traits,
    });
    if ("error" in result) return result.error;
    router.push(`/home?pet=${result.petId}`);
    return null;
  }

  const name = draft.name.trim();
  // Anything typed or picked would be lost by closing, so it asks first.
  const entered =
    name !== "" || draft.species !== null || draft.photoUrl !== null;

  return (
    <FlowShell
      closeHref={closeHref}
      closeLabel="Close and leave onboarding"
      confirmClose={
        entered
          ? {
              title: name
                ? `Leave without ${name}?`
                : "Leave without your pet?",
              description: "What you've entered so far won't be kept.",
              leave: "Leave",
            }
          : undefined
      }
      progress={{
        value: steps.indexOf(step) + (revealed ? 1 : 0),
        max: steps.length,
        label: "Getting started",
      }}
      mood={step === "reveal" ? "petWorld" : "flow"}
      // A `display: contents` slot, so the steps' buttons lay out as the
      // footer's own children.
      footer={<div ref={setFooter} className="contents" />}
    >
      <FooterSlotProvider value={footer}>
        {(step === "role" || step === "data") && (
          <ConsentStep
            screen={step}
            onScreen={go}
            onAgree={agree}
            focusOnMount={moved}
          />
        )}
        {step === "name" && (
          <NameStep
            draft={draft}
            onChange={(changes) =>
              setDraft((current) => ({ ...current, ...changes }))
            }
            onBack={consented ? undefined : () => go("data")}
            onContinue={() => go("photo")}
            focusOnMount={moved}
          />
        )}
        {step === "photo" && (
          <PhotoStep
            name={name}
            photoUrl={draft.photoUrl}
            onPhoto={setPhoto}
            readingBusy={readingBusy}
            onBack={() => go("name")}
            onContinue={() => {
              if (saving && photo.current) void startUpload(photo.current);
              go("details");
            }}
            focusOnMount={moved}
          />
        )}
        {step === "details" && draft.species && (
          <DetailsStep
            name={name}
            species={draft.species}
            details={details}
            onChange={(changes) =>
              setDetails((current) => ({ ...current, ...changes }))
            }
            onBack={() => go("photo")}
            onContinue={() => go("reveal")}
            focusOnMount={moved}
          />
        )}
        {step === "reveal" && draft.species && draft.photoUrl && (
          <RevealStep
            name={name}
            species={draft.species}
            photoUrl={draft.photoUrl}
            read={read}
            onBack={() => go("details")}
            onChoosePhoto={() => go("photo")}
            onSave={saving ? save : undefined}
            onReady={setRevealed}
          />
        )}
      </FooterSlotProvider>
    </FlowShell>
  );
}
