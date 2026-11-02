"use client";

import { CircleAlert } from "lucide-react";
import { useState, useTransition } from "react";

import { removeMedicine } from "@/app/(app)/recovery/medicine-actions";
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

/**
 * Removes a medicine from the plan after the owner confirms, with its
 * reminders and dose logs. Like every delete, the buttons are neutral
 * ink, never red.
 */
export function RemoveMedicineButton({
  medicationId,
  name,
}: {
  medicationId: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  function confirm() {
    startTransition(async () => {
      const result = await removeMedicine(medicationId);
      if (result) setProblem(result.error);
    });
  }

  return (
    <AlertDialog onOpenChange={() => setProblem(null)}>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        Remove medicine
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Its reminders and the doses you marked go too. This can&apos;t be
            undone. Only stop a medicine when your vet says so.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {problem && (
          <p role="alert" className="flex gap-2">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            {problem}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={confirm}
          >
            {pending ? "Removing…" : "Remove"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
