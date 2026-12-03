import { Suspense, type ReactNode } from "react";

import { WarmPetScenes } from "@/components/avatar/warm-pet-scenes";
import { MotionPreferences } from "@/components/design/motion-preferences";
import { ServiceWorker } from "@/components/pwa/service-worker";
import type { SidebarPet } from "@/components/shell/sidebar-pets";

import { Dock } from "./dock";
import { TopRow } from "./top-row";

/**
 * The frame of the signed-in app in the Lambing look: warm paper, a top
 * row (wordmark, pets, account) and a floating dock. There's no sidebar
 * and no top bar; the pet and the one panel or sheet beside it are the
 * screen. Screens not redesigned yet render inside it unchanged.
 *
 * Emergency screens turn the ground white and drop the pets and the dock;
 * flows keep their own header instead of the row and the dock.
 */
export function LambingShell({
  pets,
  children,
}: {
  pets: readonly SidebarPet[];
  children: ReactNode;
}) {
  return (
    <MotionPreferences>
      <WarmPetScenes species={pets.map((pet) => pet.species)} />
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-snow px-4 py-2 font-extrabold text-ube-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh flex-col bg-paper emergency:bg-white">
        {/* The pet pills read the `pet` search parameter. */}
        <Suspense fallback={<div className="h-16 md:h-20" />}>
          <TopRow pets={pets} />
        </Suspense>
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
      </div>
      <Suspense>
        <Dock pets={pets} />
      </Suspense>
      <ServiceWorker />
    </MotionPreferences>
  );
}
