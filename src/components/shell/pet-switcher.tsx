import Link from "next/link";

import {
  CHIP,
  CHIP_IDLE,
  CHIP_INTERACTIVE,
  CHIP_PICKED,
} from "@/components/ui/chip";
import type { Pet } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

/**
 * Chips for moving between the owner's pets on a screen, on phones and
 * tablets; on desktop the sidebar lists the pets instead. The chosen pet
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
    <nav aria-label="Pets" className="flex flex-wrap gap-2 lg:hidden">
      {pets.map((pet) => {
        const current = pet.id === currentId;
        return (
          <Link
            key={pet.id}
            href={`${path}?pet=${pet.id}`}
            aria-current={current ? "true" : undefined}
            className={cn(
              CHIP,
              CHIP_INTERACTIVE,
              current ? CHIP_PICKED : CHIP_IDLE,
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
