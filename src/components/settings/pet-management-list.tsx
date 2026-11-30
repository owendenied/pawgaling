"use client";

import { PenLine, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { deletePet } from "@/app/(app)/settings/actions";
import type { PetAvatarTraits } from "@/components/avatar/types";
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

      <div className="divide-y-2 divide-line overflow-hidden rounded-card border-2 border-line bg-snow">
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
                  <PenLine aria-hidden className="size-3.5" />
                  Details
                </Link>
                <Link
                  href={`/settings/pets/${pet.id}/avatar`}
                  className={buttonVariants({
                    variant: "secondary",
                    size: "sm",
                  })}
                >
                  <Pencil aria-hidden className="size-3.5" />
                  Edit avatar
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
                          className="border-2 border-line text-muted hover:border-ink hover:text-ink"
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
