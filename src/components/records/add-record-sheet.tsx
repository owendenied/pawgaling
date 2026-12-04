"use client";

import { Dialog } from "@base-ui/react/dialog";
import { PenLine, ScanText, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { PlusIcon } from "@/components/icons/place-icons";
import { Button } from "@/components/ui/button";
import { PRESSABLE_CARD } from "@/components/ui/card";
import { Chevron, IconTile, type Tone } from "@/components/ui/row";
import { cn } from "@/lib/utils";

/**
 * Records' one main action. Adding a record starts with a choice, scan
 * the card or type it in, so the button opens a small sheet with those
 * two as pressable cards rather than putting two buttons in the header.
 * A bottom sheet on phones and a centred card from 640px, moving like
 * the app's other dialogs (a fade only with reduced motion).
 */
export function AddRecordSheet({
  petId,
  petName,
  className,
  compact = false,
}: {
  petId: string;
  petName: string;
  className?: string;
  /** A small tonal "Add" beside the title, as in the new look. */
  compact?: boolean;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        render={
          compact ? (
            <Button
              variant="secondary"
              size="sm"
              aria-label="Add a record"
              className={className}
            />
          ) : (
            <Button className={className} />
          )
        }
      >
        <PlusIcon aria-hidden />
        {compact ? "Add" : "Add a record"}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 isolate z-50 bg-ink/40 transition-opacity duration-200 ease-out-strong data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 flex flex-col gap-5 rounded-t-stage bg-snow px-5 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-ink shadow-float outline-hidden transition-[opacity,translate,scale] duration-200 ease-out-strong data-ending-style:translate-y-4 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:translate-y-4 data-starting-style:opacity-0 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-card sm:p-6 sm:data-ending-style:translate-y-[-50%] sm:data-ending-style:scale-[0.97] sm:data-starting-style:translate-y-[-50%] sm:data-starting-style:scale-[0.97] reduce-motion:data-ending-style:translate-y-0 reduce-motion:data-starting-style:translate-y-0 sm:reduce-motion:data-ending-style:translate-y-[-50%] sm:reduce-motion:data-ending-style:scale-100 sm:reduce-motion:data-starting-style:translate-y-[-50%] sm:reduce-motion:data-starting-style:scale-100">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="type-section text-ink">
                Add a record
              </Dialog.Title>
              <Dialog.Description className="mt-1 type-body">
                A vaccine, deworming or vet visit for {petName}.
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
          <div className="flex flex-col gap-3 pb-1">
            <Choice
              href={`/records/scan?pet=${petId}`}
              tone="sky"
              icon={<ScanText />}
              label="Scan a card"
              caption="Read every line from a photo of the card."
            />
            <Choice
              href={`/records/new?pet=${petId}`}
              tone="ube"
              icon={<PenLine />}
              label="Type it in"
              caption="Add one record yourself."
            />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Choice({
  href,
  tone,
  icon,
  label,
  caption,
}: {
  href: string;
  tone: Tone;
  icon: ReactNode;
  label: string;
  caption: string;
}) {
  return (
    <Link
      href={href}
      className={cn(PRESSABLE_CARD, "flex items-center gap-4 surface p-4")}
    >
      <IconTile tone={tone} className="size-12 [&_svg]:size-6">
        {icon}
      </IconTile>
      <span className="min-w-0 flex-1">
        <span className="block type-option text-ink">{label}</span>
        <span className="mt-0.5 block type-caption text-muted">{caption}</span>
      </span>
      <Chevron />
    </Link>
  );
}
