import Link from "next/link";

import type { Pet } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

/**
 * Chips for moving between the owner's pets on a screen. The chosen pet
 * is kept in the `pet` search parameter, so it survives a reload.
 */
export function PetSwitcher({
  pets,
  currentId,
  path,
}: {
  pets: readonly Pet[];
  currentId: string;
  path: string;
}) {
  if (pets.length < 2) return null;
  return (
    <nav aria-label="Pets" className="flex flex-wrap gap-2">
      {pets.map((pet) => {
        const current = pet.id === currentId;
        return (
          <Link
            key={pet.id}
            href={`${path}?pet=${pet.id}`}
            aria-current={current ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center rounded-xl border-2 border-border bg-card px-4 font-extrabold text-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
              current && "border-ube bg-secondary text-ube-press",
            )}
          >
            {pet.name}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Picks the pet a screen should show from its `pet` search parameter.
 *
 * @returns The matching pet, or the first one when it's missing or unknown.
 */
export function choosePet<T extends Pet>(
  pets: readonly T[],
  requested: string | string[] | undefined,
): T | undefined {
  return pets.find((pet) => pet.id === requested) ?? pets[0];
}
