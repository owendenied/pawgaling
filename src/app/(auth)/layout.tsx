import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { DuoHeroStage } from "@/components/landing/duo-hero-stage";

/**
 * Sign-in and sign-up: the wordmark on white, leading home, and the form.
 * From 1024px the screen splits: the form on the left, and on the right
 * a white panel on the canvas with the landing page's swarm of pets and
 * its line, so signing in feels like the same product as the page that
 * sent you here. The panel is decoration (the form's heading names the
 * screen), so screen readers skip it.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh bg-snow lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:bg-canvas">
      <div className="flex min-h-dvh flex-col bg-snow">
        <header className="px-4 py-4 md:px-8 md:py-5">
          <Link
            href="/"
            aria-label="pawgaling, home"
            className="inline-flex rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
          >
            <Wordmark className="text-[28px] md:text-[34px]" />
          </Link>
        </header>
        <main className="flex flex-1 flex-col lg:justify-center lg:pb-20">
          {children}
        </main>
      </div>
      <aside
        aria-hidden
        className="sticky top-0 hidden h-dvh p-4 lg:block print:hidden"
      >
        {/* White, so the video's white-backed fallback (Safari) matches. */}
        <div className="flex h-full flex-col items-center justify-center gap-6 overflow-hidden rounded-stage bg-snow px-10 shadow-card">
          <DuoHeroStage className="max-w-[520px]" />
          <p className="max-w-md text-center font-heading text-[40px] leading-[1.05] font-bold text-ink">
            For the days between vet visits.
          </p>
          <p className="max-w-sm text-center type-body">
            One photo of your dog or cat becomes a daily care companion.
          </p>
        </div>
      </aside>
    </div>
  );
}
