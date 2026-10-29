"use client";

import { CircleAlert } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteRecord } from "@/app/(app)/records/actions";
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
 * Deletes a record after the owner confirms in a dialog. Like every
 * delete, the buttons are neutral ink, never red.
 */
export function DeleteRecordButton({
  recordId,
  description,
}: {
  recordId: string;
  /** e.g. "Anti-rabies, given Mar 14, 2026, leaves Bantay's records." */
  description: string;
}) {
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);

  function confirm() {
    startTransition(async () => {
      // Success redirects to Records; only an error comes back.
      const result = await deleteRecord(recordId);
      if (result) setProblem(result.error);
    });
  }

  return (
    <AlertDialog onOpenChange={() => setProblem(null)}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        Delete record
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this record?</AlertDialogTitle>
          <AlertDialogDescription>
            {description} This can&apos;t be undone.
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
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
