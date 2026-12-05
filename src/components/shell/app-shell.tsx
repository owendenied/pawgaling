import type { ReactNode } from "react";

import { WarmPetScenes } from "@/components/avatar/warm-pet-scenes";
import { MotionPreferences } from "@/components/design/motion-preferences";
import { ServiceWorker } from "@/components/pwa/service-worker";

import { AppSidebar } from "./app-sidebar";
import { BottomNav } from "./bottom-nav";
import type { SidebarPet } from "./sidebar-pets";
import { TopBar } from "./top-bar";

export interface ShellViewer {
  kind: "owner" | "demo";
  email: string | null;
  canSignOut: boolean;
}

/**
 * The frame of the signed-in app:
 * - phones and tablets (< 1024px): a top bar (the pet switch, Settings,
 *   and Sign out or the demo's "Sample pets" chip) and the floating
 *   bottom bar;
 * - desktop (1024px+): the sidebar, which folds into an icon rail and
 *   carries the demo's card at its foot.
 * The demo never gets a banner across the screen.
 */
export function AppShell({
  pets,
  viewer,
  children,
}: {
  pets: readonly SidebarPet[];
  viewer?: ShellViewer;
  children: ReactNode;
}) {
  return (
    <MotionPreferences>
      <WarmPetScenes species={pets.map((pet) => pet.species)} />
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-card px-4 py-2 font-extrabold text-ube focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="lg:flex">
        <AppSidebar pets={pets} viewer={viewer} />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col bg-canvas">
          <TopBar pets={pets} viewer={viewer} />
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
        </div>
      </div>
      <BottomNav pets={pets} />
      <ServiceWorker />
    </MotionPreferences>
  );
}
