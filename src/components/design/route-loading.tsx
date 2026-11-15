import { Skeleton } from "@/components/ui/skeleton";

import { PawLoader } from "./paw-loader";

/**
 * A section's loading state, used by its `loading.tsx`: the paw loader
 * over chunky skeleton blocks in the rough shape of the screen to come.
 * Never a bare spinner. `shape` picks the outline.
 */
export function RouteLoading({
  label,
  shape = "list",
}: {
  /** Read to screen readers, such as "Loading your records". */
  label: string;
  shape?: "list" | "room" | "timeline" | "flow";
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-6 pb-32 md:px-8 md:pt-10">
      <PawLoader label={label} className="self-start" />
      {shape === "room" && (
        <>
          <Skeleton className="aspect-[81/80] w-full rounded-stage md:aspect-[16/9]" />
          <Skeleton className="h-28 w-full rounded-card" />
        </>
      )}
      {shape === "timeline" && (
        <>
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-28 w-full rounded-card" />
          {/* The healing timeline: stops along one track. */}
          <div className="relative my-6 flex items-center justify-between">
            <Skeleton className="absolute inset-x-3 h-2 rounded-full" />
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="relative size-7 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-24 w-full rounded-card" />
        </>
      )}
      {shape === "flow" && (
        <>
          <Skeleton className="h-4 w-full rounded-full" />
          <Skeleton className="mt-6 h-9 w-3/4" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </>
      )}
      {shape === "list" && (
        <>
          <Skeleton className="h-9 w-1/2" />
          <Skeleton className="h-32 w-full rounded-card" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </>
      )}
    </div>
  );
}
