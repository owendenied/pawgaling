"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { cn } from "@/lib/utils";

/**
 * The submit button inside a "try the sample pet" form. While the demo
 * starts it says so and can't be pressed again, so a slow connection
 * never looks like nothing happened.
 */
export function DemoButton({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-disabled={pending || undefined}
      // Pressing again while it's starting would only start it twice.
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
      className={cn(className, pending && "cursor-wait")}
    >
      {pending ? "Opening the sample pet…" : children}
    </button>
  );
}
