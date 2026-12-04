"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type DeleteResult = { error: string } | void;

/**
 * A quiet delete button that asks first. Deletes are ink (`destructive`),
 * never gumamela, which is kept for emergencies. The action runs only after
 * the owner confirms; an error is shown under the button.
 */
export function ConfirmDeleteButton({
  label,
  title,
  description,
  confirmLabel,
  action,
  className,
  wide = false,
}: {
  /** The button's text, e.g. "Delete video". */
  label: string;
  title: string;
  description: string;
  /** The confirm button's text, e.g. "Delete video". */
  confirmLabel: string;
  /** A server action; it revalidates the page itself. */
  action: () => Promise<DeleteResult>;
  className?: string;
  /**
   * The new look: a full-width ink button at the foot of a form, as the
   * design system asks of deletes, rather than a small outlined one.
   */
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && "error" in result) {
        setError(result.error);
      }
      setOpen(false);
    });
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        wide ? "items-stretch" : "items-start",
        className,
      )}
    >
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogTrigger
          render={
            wide ? (
              <Button
                type="button"
                variant="destructive"
                size="lg"
                disabled={pending}
                // Solid ink at the foot of a form, under the panel's one
                // ube button: serious, and still never red.
                className="bg-ink text-white [--edge:var(--color-black)]"
              />
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                className="border-2 border-line text-muted hover:border-ink hover:text-ink"
              />
            )
          }
        >
          <Trash2 aria-hidden className={wide ? "size-5" : "size-3.5"} />
          {pending ? "Deleting…" : label}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={confirm}
            >
              {pending ? "Deleting…" : confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {error && (
        <p role="alert" className="type-caption font-bold text-ink">
          {error}
        </p>
      )}
    </div>
  );
}
