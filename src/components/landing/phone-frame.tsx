import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A drawn phone, holding real app components as the landing page's
 * pictures, so the marketing page can never drift from the product.
 *
 * It is a picture: screen readers get `label`, and the screen inside is
 * inert, so its buttons and options can't be focused or pressed.
 */
export function PhoneFrame({
  label,
  children,
  className,
}: {
  /** What the picture shows, for screen readers. */
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure
      role="img"
      aria-label={label}
      className={cn(
        "relative m-0 h-[484px] w-[276px] shrink-0 rounded-[46px] border-[10px] border-ink bg-snow",
        className,
      )}
    >
      {/* The side buttons and the camera island: drawing, nothing more. */}
      <span
        aria-hidden
        className="absolute top-28 -right-[13px] h-16 w-[3px] rounded-full bg-ink"
      />
      <span
        aria-hidden
        className="absolute top-24 -left-[13px] h-10 w-[3px] rounded-full bg-ink"
      />
      <span
        aria-hidden
        className="absolute top-2.5 left-1/2 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-ink"
      />
      <div
        inert
        className="flex h-full flex-col overflow-hidden rounded-[36px] px-4 pt-12 pb-5 select-none"
      >
        {children}
      </div>
    </figure>
  );
}
