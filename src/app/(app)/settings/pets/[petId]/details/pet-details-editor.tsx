"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";

import { useLambing } from "@/components/lambing/look-context";
import {
  Field,
  PetDetailsFields,
  Problem,
} from "@/components/pets/pet-details-fields";
import { FlowQuestion, FlowShell } from "@/components/shell/flow-shell";
import { Button } from "@/components/ui/button";
import { FIELD, FIELD_HINT, LAMBING_FIELD } from "@/components/ui/field";
import { manilaDay } from "@/lib/format/dates";
import {
  detailsFormFromPet,
  petDetailsFromForm,
  type PetDetailsForm,
} from "@/lib/pets/details";
import type { Pet } from "@/lib/types/pet";

import { savePetDetails } from "./actions";

/**
 * Settings' "Edit details": the pet's name and the details onboarding
 * asked for, filled in from what's saved. The demo shows the form but
 * can't save it.
 */
export function PetDetailsEditor({
  pet,
  saving,
  remove,
}: {
  pet: Pick<
    Pet,
    | "id"
    | "name"
    | "species"
    | "breed"
    | "isMixedBreed"
    | "birthDate"
    | "sex"
    | "weightKg"
  >;
  /** True for signed-in owners; false in demo mode. */
  saving: boolean;
  /** The new look only: deleting the pet, at the foot of the form. */
  remove?: ReactNode;
}) {
  const lambing = useLambing() !== null;
  // Fixed when the screen opens, so the date field's limit stays put.
  const [today] = useState(() => manilaDay(new Date()));
  const [name, setName] = useState(pet.name);
  const [details, setDetails] = useState<PetDetailsForm>(() =>
    detailsFormFromPet(pet),
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const trimmed = name.trim();
  const checked = petDetailsFromForm(details, pet.species, today);
  const ready = trimmed !== "" && checked !== null;
  // The name shown in the form's own labels while it's being typed.
  const label = trimmed || pet.name;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!checked || !ready || !saving) return;
    setProblem(null);
    startTransition(async () => {
      const result = await savePetDetails({
        petId: pet.id,
        name: trimmed,
        ...checked,
      }).catch(() => ({
        error: "Check your connection and try again.",
      }));
      if ("error" in result) {
        setProblem(result.error);
        return;
      }
      router.push("/settings");
    });
  }

  const fields = (
    <>
      <Field label="Name">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={40}
          autoComplete="off"
          required
          className={lambing ? LAMBING_FIELD : FIELD}
        />
      </Field>

      <PetDetailsFields
        name={label}
        species={pet.species}
        details={details}
        today={today}
        onChange={(changes) =>
          setDetails((current) => ({ ...current, ...changes }))
        }
      />
    </>
  );

  if (lambing)
    return (
      <FlowShell
        petId={pet.id}
        closeHref="/settings"
        closeLabel="Back to Settings"
        footer={
          <Button
            type="submit"
            form="pet-details"
            size="lg"
            disabled={!ready || !saving || pending}
          >
            {pending ? "Saving…" : "Save details"}
          </Button>
        }
      >
        <FlowQuestion stepKey="details" title="Edit details">
          {/* No species field, so nothing to explain about keeping it. */}
          <form
            id="pet-details"
            className="flex flex-col gap-6"
            onSubmit={submit}
            noValidate
          >
            {fields}
            {problem && <Problem>{problem}</Problem>}
            {!saving && (
              <p className="text-[14px] leading-normal font-bold text-muted">
                Sample pets can&apos;t be changed while trying the demo. Create
                an account to manage your own pets.
              </p>
            )}
          </form>
          {remove}
        </FlowQuestion>
      </FlowShell>
    );

  return (
    <form className="flex flex-col gap-7" onSubmit={submit} noValidate>
      {fields}

      <p className={FIELD_HINT}>
        {label} stays a {pet.species}: the avatar and checks are made for one.
        To change that, add a new pet.
      </p>

      {problem && <Problem>{problem}</Problem>}
      {!saving && (
        <p className="type-caption text-muted">
          Sample pets can&apos;t be changed while trying the demo. Create an
          account to manage your own pets.
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={!ready || !saving || pending}
        className="w-full sm:w-auto sm:self-start"
      >
        {pending ? "Saving…" : "Save details"}
      </Button>
    </form>
  );
}
