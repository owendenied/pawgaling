"use client";

import { usePathname, useSearchParams } from "next/navigation";

import { sectionFor, type SidebarPet } from "@/components/shell/sidebar-pets";

/**
 * The pet on screen, for the shell's pet pills and its Check button. Like
 * the pages themselves, it reads the `pet` search parameter and falls
 * back to the first pet.
 *
 * @param pets - The owner's pets, in the shell's order.
 * @returns The current pet (if any) and the link that shows another pet
 *   in the same section.
 */
export function useCurrentPet(pets: readonly SidebarPet[]) {
  const pathname = usePathname();
  const chosen = useSearchParams().get("pet");
  const current = pets.find((pet) => pet.id === chosen) ?? pets[0] ?? null;
  const section = sectionFor(pathname);
  return {
    current,
    hrefFor: (id: string) => `${section}?pet=${id}`,
  };
}
