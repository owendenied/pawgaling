"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import type { TriageProblem as Problem } from "@/lib/types/check";

const COPY: Record<Problem, { title: string; body: string; retry: boolean }> = {
  busy: {
    title: "Pawgaling is busy right now",
    body: "Lots of checks are running. Your check is saved, so you can try again in a moment.",
    retry: true,
  },
  timeout: {
    title: "That took too long",
    body: "Your check is saved. Try again, and it may go through this time.",
    retry: true,
  },
  limit: {
    title: "That's a lot of checks for today",
    body: "Your check is saved. You can finish it tomorrow from your earlier checks.",
    retry: false,
  },
  invalid: {
    title: "We couldn't finish this check",
    body: "Your check is saved. Try again.",
    retry: true,
  },
  error: {
    title: "We couldn't finish this check",
    body: "Your check is saved. Check your connection and try again.",
    retry: true,
  },
};

/**
 * What the waiting screen shows when triage couldn't finish: why, in
 * plain words, a retry when one can help, and a reminder that a vet
 * never has to wait for the app. Still and calm, in a bordered card.
 */
export function TriageProblem({
  problem,
  name,
  petId,
  onRetry,
  back,
}: {
  problem: Problem;
  name: string;
  petId: string;
  onRetry: () => void;
  /** Where "back" goes; the pet's earlier checks unless given. */
  back?: { href: string; label: string };
}) {
  const { title, body, retry } = COPY[problem];
  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-card border-2 border-line bg-snow p-5">
        <div role="alert">
          <p className="type-section text-ink">{title}</p>
          <p className="mt-1.5 type-body">{body}</p>
        </div>
        <p className="mt-4 border-t-2 border-line pt-4 font-bold text-ink">
          If {name} seems worse, or you&apos;re worried, go to a vet now.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        {retry && (
          <Button size="lg" onClick={onRetry}>
            Try again
          </Button>
        )}
        <Link
          // Saved checks wait in the Journal's Checks filter.
          href={back?.href ?? `/journal?pet=${petId}&show=checks`}
          className={buttonVariants({
            size: "lg",
            variant: retry ? "secondary" : "default",
          })}
        >
          {back?.label ?? "Earlier checks"}
        </Link>
      </div>
    </div>
  );
}
