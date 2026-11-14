"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
  type ReactElement,
  type ReactNode,
} from "react";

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

interface EndPlanProps {
  planId: string;
  petId: string;
  petName: string;
  /** True for a signed-in owner; false in the demo. */
  saving: boolean;
}

/**
 * Ends the plan: "recovered" opens the Galing! celebration, "stopped"
 * just ends it. The demo saves nothing and goes straight to the
 * celebration.
 */
function useEndPlan({ planId, petId, saving }: EndPlanProps) {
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
    <p role="alert" className="flex gap-2 type-body">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {problem}
    </p>
  );
  return { pending, end, problemLine, clear: () => setProblem(null) };
}

/**
 * A trigger for "Mark the recovery as done?": the flag at the end of the
 * timeline, or the Next up card's button once every check-in is done.
 * The confirmation is a `success` button: it says something is done.
 */
export function AllBetterDialog({
  label,
  className,
  render,
  children,
  ...plan
}: EndPlanProps & {
  /** The trigger's accessible name, when its text doesn't say enough. */
  label?: string;
  className?: string;
  /** The element to use as the trigger, e.g. a `<Button>`. */
  render?: ReactElement;
  /** What the trigger shows. */
  children: ReactNode;
}) {
  const { pending, end, problemLine, clear } = useEndPlan(plan);
  return (
    <AlertDialog onOpenChange={clear}>
      <AlertDialogTrigger
        aria-label={label}
        className={className}
        render={render}
      >
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Mark the recovery as done?</AlertDialogTitle>
          <AlertDialogDescription>
            Only when {plan.petName} is back to normal. If you&apos;re not sure,
            ask your vet first. Check-ins and reminders still to come stop.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {problemLine}
        <AlertDialogFooter>
          <AlertDialogCancel>Not yet</AlertDialogCancel>
          <AlertDialogAction
            variant="success"
            disabled={pending}
            onClick={() => end("recovered")}
          >
            {pending ? "Finishing…" : "Yes, all better"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** "Stop the plan": a quiet text button at the end, with a confirmation. */
export function StopPlanButton(plan: EndPlanProps) {
  const { pending, end, problemLine, clear } = useEndPlan(plan);
  return (
    <AlertDialog onOpenChange={clear}>
      <AlertDialogTrigger
        render={
          <Button
            variant="link"
            className="self-center text-muted hover:text-ink lg:self-start"
          />
        }
      >
        Stop the plan
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Stop this recovery plan?</AlertDialogTitle>
          <AlertDialogDescription>
            Check-ins and reminders still to come stop; what you&apos;ve done so
            far stays in {plan.petName}&apos;s journal. Keep any medicine going
            as your vet said.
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
  );
}
