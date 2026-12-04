"use client";

import { Printer, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { ScreenMood } from "@/components/design/screen-mood";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/**
 * A document screen in the new look, such as the vet summary: the paper
 * ground with the wordmark and one close button over it, and the
 * document in a centred column. There's no pet, no pets row and no dock:
 * the page is something to read, keep and hand to the vet.
 *
 * It hides the app's own row and dock the way a flow does (the
 * `in-flow:` variant reads `data-flow-shell`).
 */
export function DocPage({
  title,
  closeHref,
  closeLabel,
  children,
}: {
  /** What the document is, for its region's name. */
  title: string;
  /** Where closing goes when there's no page to go back to. */
  closeHref: string;
  /** "Back to Records". */
  closeLabel: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <ScreenMood mood="results" className="flex flex-col">
      <div data-flow-shell className="flex flex-1 flex-col pb-14 lg:pb-20">
        <header className="flex h-16 items-center justify-between gap-3 px-4 md:h-20 md:px-8 print:hidden">
          <Link href="/home" className={cn("rounded-lg", FOCUS)}>
            <Wordmark className="text-[25px] md:text-[30px]" />
          </Link>
          <button
            type="button"
            aria-label={closeLabel}
            // Back to wherever the summary was opened from (Records, a
            // result, a plan); a page opened on its own goes to closeHref.
            onClick={() =>
              window.history.length > 1 ? router.back() : router.push(closeHref)
            }
            className={cn(
              "flex size-11 press items-center justify-center rounded-full bg-snow text-ink ring-1 ring-ink/5",
              FOCUS,
            )}
          >
            <X aria-hidden className="size-[22px]" strokeWidth={2.4} />
          </button>
        </header>
        <section
          aria-label={title}
          className="w-full lg:mx-auto lg:max-w-[820px] lg:pt-[100px]"
        >
          {children}
        </section>
      </div>
    </ScreenMood>
  );
}

/** Prints the page; the document's own print styles keep only the paper. */
export function PrintButton({ className }: { className?: string }) {
  return (
    <Button
      variant="outline"
      className={className}
      onClick={() => window.print()}
    >
      <Printer aria-hidden />
      Print
    </Button>
  );
}
