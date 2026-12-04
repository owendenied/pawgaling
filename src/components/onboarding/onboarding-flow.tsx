"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  readPetTraits,
  recordConsent,
  savePet,
  type TraitsReading,
} from "@/app/(onboarding)/onboarding/actions";
import { useLambing } from "@/components/lambing/look-context";
import { OnboardStage } from "@/components/lambing/onboard-stage";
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

// The pet comes first: its name and species are typed, never uploaded,
// so the agreements can wait until just before the photo (the first
// thing that leaves the phone).
const STEPS = ["name", "role", "data", "photo", "details", "reveal"] as const;
type Step = (typeof STEPS)[number];
const CONSENT_STEPS: readonly Step[] = ["role", "data"];

/**
 * Onboarding, one small thing per screen inside the flow shell: the
 * pet's name and species first, then what Pawgaling is and what happens
 * to data (the two consent screens), a photo, its details, then the
 * avatar reveal. For a signed-in owner, consent is saved before the photo
 * step, so before anything is uploaded (owners who already agreed to this
 * version skip it). The photo is optional; it
 * uploads only when it's read for suggestions or when the owner saves,
 * and the pet is saved once they confirm the avatar. In the demo nothing
 * is saved.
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
  const lambing = useLambing() !== null;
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

  function go(next: Step) {
    setMoved(true);
    setRevealed(false);
    setStep(next);
  }

  async function agree(): Promise<boolean> {
    if (saving && !(await recordConsent())) return false;
    go("photo");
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

  const name = draft.name.trim();
  // The new look goes back with the header's chevron; the first step's
  // chevron leaves onboarding instead.
  const back: Partial<Record<Step, () => void>> = {
    role: () => go("name"),
    data: () => go("role"),
    photo: () => go(consented ? "name" : "data"),
    details: () => go("photo"),
    reveal: () => go("details"),
  };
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
      chevron
      noPet
      onBack={lambing ? back[step] : undefined}
      aside={
        lambing && (
          // The bar says the same to screen readers ("Step 1 of 6").
          <span
            aria-hidden
            className="block min-w-11 text-right text-[13px] font-extrabold text-muted tabular-nums"
          >
            {steps.indexOf(step) + 1} of {steps.length}
          </span>
        )
      }
      // A `display: contents` slot, so the steps' buttons lay out as the
      // footer's own children.
      footer={<div ref={setFooter} className="contents" />}
    >
      <FooterSlotProvider value={footer}>
        {lambing && step !== "reveal" && (
          <OnboardStage
            name={draft.name}
            typing={step === "name"}
            frame={step === "photo" ? { photoUrl: draft.photoUrl } : undefined}
          />
        )}
        {(step === "role" || step === "data") && (
          <ConsentStep
            screen={step}
            onScreen={go}
            onBack={() => go("name")}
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
            onContinue={() => go(consented ? "photo" : "role")}
            focusOnMount={moved}
          />
        )}
        {step === "photo" && (
          <PhotoStep
            name={name}
            photoUrl={draft.photoUrl}
            suggestFromPhoto={draft.suggestFromPhoto}
            onSuggestFromPhoto={(suggestFromPhoto) =>
              setDraft((current) => ({ ...current, suggestFromPhoto }))
            }
            onPhoto={setPhoto}
            onRemovePhoto={removePhoto}
            readingBusy={readingBusy}
            onBack={() => go(consented ? "name" : "data")}
            onContinue={() => {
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
        {step === "reveal" && draft.species && petDetails && (
          <RevealStep
            name={name}
            species={draft.species}
            breed={petDetails.breed}
            photoUrl={draft.suggestFromPhoto ? draft.photoUrl : null}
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
