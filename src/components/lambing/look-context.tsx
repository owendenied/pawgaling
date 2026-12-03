"use client";

import { createContext, use, type ReactNode } from "react";

import type { SidebarPet } from "@/components/shell/sidebar-pets";
import type { Pet } from "@/lib/types/pet";

interface LambingValue {
  /** The owner's pets, so a stage can draw the pet on screen. */
  pets: readonly Pet[];
  /** The same pets with their photos, for the small faces. */
  faces: readonly SidebarPet[];
}

const LambingContext = createContext<LambingValue | null>(null);

/**
 * Marks everything inside as rendering in the Lambing look, and hands the
 * owner's pets to the stages that draw them. The shell and the onboarding
 * layout put it around their screens while the look sits behind its
 * cookie; shared pieces such as `Page` and `FlowShell` read it to pick
 * their frame.
 */
export function LambingProvider({
  pets,
  faces,
  children,
}: LambingValue & { children: ReactNode }) {
  return <LambingContext value={{ pets, faces }}>{children}</LambingContext>;
}

/**
 * The Lambing look's values, or null outside it (the classic look).
 */
export function useLambing(): LambingValue | null {
  return use(LambingContext);
}
