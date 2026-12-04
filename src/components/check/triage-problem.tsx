"use client";

import { Check } from "lucide-react";
import Link from "next/link";

import { useLambing } from "@/components/lambing/look-context";
import { Button, buttonVariants } from "@/components/ui/button";
import type { TriageProblem as Problem } from "@/lib/types/check";
import { cn } from "@/lib/utils";

/** What each problem says, and whether trying again can help. */
export const PROBLEM_COPY: Record<
  Problem,
  { title: string; body: string; retry: boolean }
> = {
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
  titled = true,
  actions = true,
}: {
  problem: Problem;
  name: string;
  petId: string;
  onRetry: () => void;
  /** Where "back" goes; the pet's earlier checks unless given. */
  back?: { href: string; label: string };
  /** New look: false when the flow's question already says the title. */
  titled?: boolean;
  /** New look: false when the flow's bottom bar holds the buttons. */
  actions?: boolean;
}) {
  const { title, body, retry } = PROBLEM_COPY[problem];
  const lambing = useLambing() !== null;
  const backHref = back?.href ?? `/journal?pet=${petId}&show=checks`;
  const backLabel = back?.label ?? "Earlier checks";

  if (lambing)
    return (
      <div className={cn("flex flex-col", !titled && "-mt-4")}>
        <div role="alert">
          {titled && <p className="mb-2 type-question text-ink">{title}</p>}
          <p className="text-[16px] leading-[1.55] text-ink-soft">{body}</p>
        </div>
        <p className="mt-5 flex items-center gap-3 rounded-[18px] bg-calamansi-tint p-3.5 font-extrabold text-calamansi-ink">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-calamansi text-ink"
          >
            <Check className="size-[18px]" strokeWidth={3} />
          </span>
          Everything you sent about {name} is saved.
        </p>
        <p className="mt-4 text-[14px] leading-normal font-bold text-ink-soft">
          If {name} seems worse, or you&apos;re worried, don&apos;t wait for the
          app. Go to a vet now.
        </p>
        {actions && (
          <div className="mt-8 flex flex-col gap-3">
            {retry && (
              <Button size="lg" onClick={onRetry}>
                Try again
              </Button>
            )}
            <ProblemBack href={backHref} label={backLabel} main={!retry} />
          </div>
        )}
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="surface p-5">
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
          href={backHref}
          className={buttonVariants({
            size: "lg",
            variant: retry ? "secondary" : "default",
          })}
        >
          {backLabel}
        </Link>
      </div>
    </div>
  );
}

/**
 * The new look's way back from a problem: a quiet text link under "Try
 * again", or the main button when trying again can't help.
 */
export function ProblemBack({
  href,
  label,
  main,
}: {
  href: string;
  label: string;
  main: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        main
          ? buttonVariants({ size: "lg" })
          : "self-center rounded-lg p-1.5 font-heading text-[16px] font-semibold text-ube-ink outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
      }
    >
      {label}
    </Link>
  );
}
