import { Skeleton } from "@/components/ui/skeleton";

import { PetRunningLoader } from "./pet-running-loader";

/**
 * A section's loading state, used by its `loading.tsx`: Duolingo-style
 * centered running-pet companion above clean skeleton blocks in the rough
 * shape of the screen to come. Never a bare spinner.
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
      <PetRunningLoader
        label={label}
        tip="Getting your pet's care space ready…"
      />
      {shape === "room" && (
        <>
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-card" />
        </>
      )}
      {shape === "timeline" && (
        <>
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="relative my-4 flex items-center justify-between">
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
          <Skeleton className="mt-4 h-9 w-3/4" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 w-full rounded-2xl" />
          ))}
        </>
      )}
      {shape === "list" && (
        <>
          <Skeleton className="h-28 w-full rounded-card" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 w-full rounded-2xl" />
          ))}
        </>
      )}
    </div>
  );
}
