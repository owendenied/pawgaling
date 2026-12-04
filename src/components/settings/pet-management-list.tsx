"use client";

import { IdCard, Palette, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { deletePet } from "@/app/(app)/settings/actions";
import type { PetAvatarTraits } from "@/components/avatar/types";
import { useLambing } from "@/components/lambing/look-context";
import { ROW_GROUP } from "@/components/lambing/rows";
import { PetPhoto } from "@/components/pets/pet-photo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Species } from "@/lib/types/common";

// The new look's small paper buttons in a pet's row.
const MINI =
  "inline-flex h-9 press items-center rounded-[11px] bg-paper px-3 font-heading text-[14px] font-semibold text-ink outline-hidden hover:bg-paper-deep focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

export interface ManagedPet {
  id: string;
  name: string;
  subtitle: string;
  species: Species;
  coat: string;
  photoUrl?: string;
  traits?: PetAvatarTraits;
}

/**
 * Settings -> Your Pets list with Edit details, Edit avatar and safe Delete Pet
 * confirmation.
 * Destructive actions always use neutral `ink` (`variant="destructive"`), never
 * emergency `gumamela`.
 */
export function PetManagementList({
  pets,
  saving,
}: {
  pets: readonly ManagedPet[];
  /** True for signed-in owners; false in demo mode. */
  saving: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const lambing = useLambing() !== null;

  function handleDelete(petId: string) {
    setError(null);
    setDeletingId(petId);
    startTransition(async () => {
      const result = await deletePet(petId);
      if (result && "error" in result) {
        setError(result.error);
        setDeletingId(null);
      }
    });
  }

  // The new look: each pet with Details and Look; removing a pet lives
  // at the foot of its details, so the row stays short on a phone.
  if (lambing)
    return (
      <div className="flex flex-col gap-3">
        <div className={ROW_GROUP}>
          {pets.map((pet) => (
            <div key={pet.id} className="flex items-center gap-3.5 px-4 py-3.5">
              <PetPhoto
                species={pet.species}
                photoUrl={pet.photoUrl}
                coat={pet.coat}
                traits={pet.traits}
                size={48}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-[18px] leading-tight font-semibold text-ink">
                  {pet.name}
                </p>
                <p className="truncate text-[13.5px] font-bold text-paper-muted">
                  {pet.subtitle}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href={`/settings/pets/${pet.id}/details`}
                  aria-label={`${pet.name}'s details`}
                  className={MINI}
                >
                  Details
                </Link>
                <Link
                  href={`/settings/pets/${pet.id}/avatar`}
                  aria-label={`Change ${pet.name}'s look`}
                  className={MINI}
                >
                  Look
                </Link>
              </div>
            </div>
          ))}
          <Link
            href="/onboarding"
            className="flex min-h-[76px] items-center gap-3.5 px-4 py-3.5 outline-hidden hover:bg-paper/60 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ube focus-visible:outline-solid active:bg-paper"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ube-tint text-ube-ink">
              <Plus aria-hidden className="size-5 stroke-[2.4]" />
            </span>
            <span className="text-[16px] font-extrabold text-ink">
              Add a pet
            </span>
          </Link>
        </div>
        {!saving && (
          <p className="text-[13px] font-bold text-paper-muted">
            Sample pets can&apos;t be changed or deleted while trying the demo.
          </p>
        )}
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p
          role="alert"
          className="rounded-2xl border-2 border-ink bg-snow px-4 py-3 text-sm font-bold text-ink"
        >
          {error}
        </p>
      )}

      <div className="divide-y divide-line overflow-hidden surface">
        {pets.map((pet) => {
          const isBusy = pending && deletingId === pet.id;
          return (
            <div
              key={pet.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <PetPhoto
                  species={pet.species}
                  photoUrl={pet.photoUrl}
                  coat={pet.coat}
                  traits={pet.traits}
                  size={44}
                />
                <div className="min-w-0">
                  <p className="truncate font-heading text-[17px] font-bold text-ink">
                    {pet.name}
                  </p>
                  <p className="truncate text-sm font-semibold text-muted">
                    {pet.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/settings/pets/${pet.id}/details`}
                  aria-label={`Edit ${pet.name}'s details`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <IdCard aria-hidden className="size-4" />
                  Details
                </Link>
                <Link
                  href={`/settings/pets/${pet.id}/avatar`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <Palette aria-hidden className="size-4" />
                  Avatar
                </Link>

                {saving ? (
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={pending}
                          aria-label={`Delete ${pet.name}`}
                          title={`Delete ${pet.name}`}
                          className="text-muted hover:text-ink"
                        />
                      }
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Delete {pet.name}&apos;s profile?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently removes {pet.name}&apos;s profile,
                          symptom checks, health records, reminders, and
                          recovery plans. This can&apos;t be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={isBusy}>
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          disabled={isBusy}
                          onClick={() => handleDelete(pet.id)}
                        >
                          {isBusy ? "Deleting…" : `Delete ${pet.name}`}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled
                    aria-label={`Delete ${pet.name} unavailable in demo`}
                    title="Sample pets can't be deleted in demo mode"
                    className="border-2 border-line text-muted opacity-50"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}

        <Link
          href="/onboarding"
          className="flex min-h-14 items-center gap-3 px-4 py-3 text-[15px] font-extrabold text-sky-ink outline-hidden hover:bg-cloud focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ube focus-visible:outline-solid"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-sky-tint text-sky-ink">
            <Plus aria-hidden className="size-5" />
          </span>
          Add a new pet
        </Link>
      </div>

      {!saving && (
        <p className="px-1 text-xs font-semibold text-muted">
          Sample pets can&apos;t be changed or deleted while trying the demo.
          Create an account to manage your own pets.
        </p>
      )}
    </div>
  );
}
