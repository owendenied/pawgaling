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
  shape?: "list" | "room" | "path" | "flow";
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
      {shape === "path" && (
        <>
          <Skeleton className="h-9 w-2/3" />
          <div className="flex flex-col items-center gap-6 py-4">
            {/* The path's zigzag, so the shape matches what loads. */}
            {[0, 44, 70, 44, 0].map((offset, index) => (
              <div key={index} style={{ transform: `translateX(${offset}px)` }}>
                <Skeleton className="size-16 rounded-full" />
              </div>
            ))}
          </div>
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
