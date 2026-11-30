import { Skeleton } from "@/components/ui/skeleton";

/**
 * A section's loading state, used by its `loading.tsx`: quiet skeleton
 * blocks in the shape of the screen to come. It stays invisible for the
 * first 300ms, so a quick navigation never flashes it, then fades in.
 * The label is for screen readers only.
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
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-2xl flex-1 animate-fade-in flex-col gap-4 px-4 pt-6 pb-32 [animation-delay:300ms] md:px-8 md:pt-10"
    >
      <span className="sr-only">{label}</span>
      {shape === "room" && (
        <>
          <Skeleton className="aspect-[4/3] w-full rounded-stage lg:aspect-[16/9]" />
          <Skeleton className="h-36 w-full rounded-card" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </>
      )}
      {shape === "timeline" && (
        <>
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-28 w-full rounded-card" />
          <div className="relative my-3 flex items-center justify-between">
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
          <Skeleton className="h-3 w-full rounded-full" />
          <Skeleton className="mt-4 h-9 w-3/4" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 w-full rounded-2xl" />
          ))}
        </>
      )}
      {shape === "list" && (
        <>
          <Skeleton className="h-9 w-1/2" />
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-16 w-full rounded-2xl" />
          ))}
        </>
      )}
    </div>
  );
}
