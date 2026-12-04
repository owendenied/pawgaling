"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Share, X } from "lucide-react";
import type { ComponentProps } from "react";

import { SharePanel } from "@/components/summary/share-panel";
import { Button } from "@/components/ui/button";
import { SHEET_BACKDROP, SHEET_POPUP } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * "Share with your vet" on the summary in the new look: the button opens
 * a sheet holding the share link, its QR code and the links already made,
 * so the document itself stays clean.
 */
export function ShareSheet({
  className,
  ...panel
}: ComponentProps<typeof SharePanel> & { className?: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        render={<Button variant="secondary" className={className} />}
      >
        <Share aria-hidden />
        Share with your vet
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className={SHEET_BACKDROP} />
        <Dialog.Popup
          className={cn(
            SHEET_POPUP,
            "max-h-[90dvh] overflow-y-auto overscroll-contain",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-heading text-[22px] font-semibold text-ink">
                Share with your vet
              </Dialog.Title>
              <Dialog.Description className="mt-1 type-body">
                A private link your vet can open, until it runs out.
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mt-1 -mr-2 text-muted"
                />
              }
            >
              <X aria-hidden strokeWidth={2.6} />
            </Dialog.Close>
          </div>
          <SharePanel {...panel} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
