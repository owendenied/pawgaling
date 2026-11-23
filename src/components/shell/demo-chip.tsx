"use client";

import { Popover } from "@base-ui/react/popover";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { leaveDemo } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

/**
 * How phones and tablets say it's a demo: one small "Sample pets" chip in
 * the top bar, instead of a banner across every screen. It opens a small
 * card: nothing is saved, Create an account, or leave. It steps aside on
 * an emergency screen, which shows one thing only.
 */
export function DemoChip() {
  return (
    <div role="region" aria-label="Demo" className="shrink-0 emergency:hidden">
      <Popover.Root>
        <Popover.Trigger
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full bg-ube-tint px-3.5 text-[14px] font-bold text-ube-ink transition-transform duration-100 ease-out-strong active:scale-[0.97] reduce-motion:transition-none",
            "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
          )}
        >
          <span aria-hidden className="size-2 rounded-full bg-ube" />
          Sample pets
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={8} align="end" className="z-50">
            <Popover.Popup className="w-[min(20rem,calc(100vw-2rem))] origin-(--transform-origin) rounded-card border-2 border-line bg-snow p-5 text-ink outline-hidden transition-[scale,opacity] duration-200 ease-out-strong data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.97] data-starting-style:opacity-0 reduce-motion:data-ending-style:scale-100 reduce-motion:data-starting-style:scale-100">
              <Popover.Title className="type-section">
                You&apos;re trying sample pets
              </Popover.Title>
              <Popover.Description className="mt-1.5 type-body">
                Nothing you do here is saved. Make an account to keep your own
                pet&apos;s records.
              </Popover.Description>
              <div className="mt-4 flex flex-col gap-2.5">
                <Link href="/sign-up" className={buttonVariants()}>
                  Create an account
                </Link>
                <form action={leaveDemo}>
                  <button
                    type="submit"
                    className={buttonVariants({
                      variant: "ghost",
                      className: "w-full",
                    })}
                  >
                    Leave demo
                  </button>
                </form>
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
