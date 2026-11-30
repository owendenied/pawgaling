import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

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
        "flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-line-edge bg-snow/60 px-6 py-8 text-center",
        className,
      )}
    >
      {art}
      <p className="type-section text-ink">{title}</p>
      {body && <p className="max-w-sm type-body">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
