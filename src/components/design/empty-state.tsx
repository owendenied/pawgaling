import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The w-paw's four beans, resting: the picture when a screen has none. */
function RestingPaw() {
  return (
    <span
      aria-hidden
      className="flex size-14 items-center justify-center rounded-full bg-ube-tint"
    >
      <svg viewBox="0 0 32 32" className="size-8 fill-ube" focusable="false">
        <ellipse cx="16" cy="20.5" rx="7" ry="6" />
        <ellipse cx="7.5" cy="13" rx="2.8" ry="3.4" />
        <ellipse cx="13" cy="8.5" rx="2.8" ry="3.5" />
        <ellipse cx="19" cy="8.5" rx="2.8" ry="3.5" />
        <ellipse cx="24.5" cy="13" rx="2.8" ry="3.4" />
      </svg>
    </span>
  );
}

/**
 * Nothing here yet: a picture (usually the pet, through its own avatar
 * props, or a drawn icon), one short line in the app's own warm voice and
 * one action. The line is a prompt, never health information.
 */
export function EmptyState({
  art,
  title,
  body,
  action,
  className,
}: {
  art?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 surface px-6 py-9 text-center",
        className,
      )}
    >
      {art ?? <RestingPaw />}
      <p className="mt-1 type-section text-ink">{title}</p>
      {body && <p className="max-w-sm type-body">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
