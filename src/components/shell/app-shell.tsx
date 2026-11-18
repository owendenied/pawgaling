import { Preload3d } from "@/components/avatar/preload-3d";
import { ServiceWorker } from "@/components/pwa/service-worker";
import { ROOMS } from "@/lib/rooms/room-contract";
import type { ReactNode } from "react";

import { MotionPreferences } from "@/components/design/motion-preferences";

import { AppSidebar } from "./app-sidebar";
import { BottomNav } from "./bottom-nav";
import type { SidebarPet } from "./sidebar-pets";
import { TopBar } from "./top-bar";

/**
 * The frame of the signed-in app. Phone and desktop are separate
 * layouts, not one stretched:
 * - phones (under 768px): each screen starts at the top, with the
 *   five-item bar along the bottom
 * - tablets (768–1023px): a bar across the top
 * - desktop (1024px up): the paper sidebar beside the screen
 *
 * `banner` sits above every screen, e.g. the demo notice. A skip link
 * jumps keyboards past the navigation.
 */
export function AppShell({
  pets,
  banner,
  children,
}: {
  pets: readonly SidebarPet[];
  banner?: ReactNode;
  children: ReactNode;
}) {
  return (
    <MotionPreferences>
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-card px-4 py-2 font-extrabold text-ube focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="lg:flex">
        <AppSidebar pets={pets} />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
          <TopBar />
          {banner}
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
        </div>
      </div>
      <BottomNav />
      {/* The owner's species only; every room, Home's living room first,
          since each place in the app draws one. */}
      <Preload3d species={pets.map((pet) => pet.species)} rooms={ROOMS} />
      <ServiceWorker />
    </MotionPreferences>
  );
}
