"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { endPlan } from "@/app/(app)/recovery/actions";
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
 * Ends a recovery plan, after the owner confirms: "all better" opens the
 * Galing! celebration, "stop" just ends it. The demo saves nothing and
 * goes straight to the celebration.
 */
export function EndPlanButtons({
  planId,
  petId,
  petName,
  saving,
}: {
  planId: string;
  petId: string;
  petName: string;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  const galing = `/recovery/galing?pet=${petId}&plan=${planId}`;

  function end(outcome: "recovered" | "stopped") {
    if (!saving) {
      if (outcome === "recovered") router.push(galing);
      return;
    }
    startTransition(async () => {
      const result = await endPlan(planId, outcome).catch(() => ({
        error: "Check your connection and try again.",
      }));
      if ("error" in result) setProblem(result.error);
      else if (outcome === "recovered") router.push(galing);
      else router.refresh();
    });
  }

  const problemLine = problem && (
    <p role="alert" className="flex gap-2">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {problem}
    </p>
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <AlertDialog onOpenChange={() => setProblem(null)}>
        <AlertDialogTrigger render={<Button size="lg" />}>
          {petName} is all better
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark the recovery as done?</AlertDialogTitle>
            <AlertDialogDescription>
              Only when {petName} is back to normal. If you&apos;re not sure,
              ask your vet first. Check-ins and reminders still to come stop.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {problemLine}
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={() => end("recovered")}
            >
              {pending ? "Finishing…" : "Yes, all better"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {saving && (
        <AlertDialog onOpenChange={() => setProblem(null)}>
          <AlertDialogTrigger render={<Button size="lg" variant="secondary" />}>
            Stop the plan
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Stop this recovery plan?</AlertDialogTitle>
              <AlertDialogDescription>
                Check-ins and reminders still to come stop; what you&apos;ve
                done so far stays in {petName}&apos;s journal. Keep any medicine
                going as your vet said.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {problemLine}
            <AlertDialogFooter>
              <AlertDialogCancel>Keep the plan</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={pending}
                onClick={() => end("stopped")}
              >
                {pending ? "Stopping…" : "Stop the plan"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
