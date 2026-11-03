"use client";

import { Popover } from "@base-ui/react/popover";
import Link from "next/link";

import { PhoneDownloadIcon } from "@/components/icons/place-icons";
import { buttonVariants } from "@/components/ui/button";

/**
 * "Get the Android app". Until the Android app exists, the button opens a
 * short note that sends the visitor to the web app instead, so it's never
 * a dead link. The note opens from the button, scaling up from 97% in
 * 200ms and closing in 150ms; with reduced motion it only fades.
 */
export function AndroidNote() {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={buttonVariants({
          variant: "secondary",
          size: "lg",
          className: "h-14 px-6 md:h-[58px]",
        })}
      >
        <PhoneDownloadIcon className="size-[22px]" />
        Get the Android app
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={10} align="start" className="z-50">
          <Popover.Popup className="w-[min(22rem,calc(100vw-2rem))] origin-(--transform-origin) rounded-3xl border-2 border-line bg-card p-5 text-ink shadow-card outline-hidden transition-[scale,opacity] duration-200 ease-out-strong data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.97] data-starting-style:opacity-0 reduce-motion:data-ending-style:scale-100 reduce-motion:data-starting-style:scale-100">
            <Popover.Title className="font-heading text-xl">
              The Android app is coming soon
            </Popover.Title>
            <Popover.Description className="mt-1.5 text-[15px] text-ink-soft">
              For now, use Pawgaling on the web: it works in your phone&apos;s
              browser, and you can add it to your Home Screen like an app.
            </Popover.Description>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link href="/home" className={buttonVariants({ size: "sm" })}>
                Use it on the web
              </Link>
              <Popover.Close
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Close
              </Popover.Close>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
