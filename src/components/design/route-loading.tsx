"use client";

import { ScreenMood } from "@/components/design/screen-mood";
import { useLambing } from "@/components/lambing/look-context";
import { Panel } from "@/components/lambing/panel";
import { NAME_FILL, PORTRAIT_BOX } from "@/components/lambing/pet-portrait";
import { useCurrentPet } from "@/components/lambing/use-current-pet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Shape = "list" | "room" | "timeline" | "flow";

/**
 * A section's loading state, used by its `loading.tsx`: quiet skeleton
 * blocks in the shape of the screen to come. It stays invisible for the
 * first 300ms, so a quick navigation never flashes it, then fades in.
 * The label is for screen readers only.
 *
 * In the new look the stage keeps the pet's name, pale and still, where
 * the portrait will stand, and the panel holds the blocks.
 */
export function RouteLoading({
  label,
  shape = "list",
}: {
  /** Read to screen readers, such as "Loading your records". */
  label: string;
  shape?: Shape;
}) {
  const lambing = useLambing() !== null;
  if (lambing) return <LambingLoading label={label} shape={shape} />;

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

/** Paper blocks on the white panel. */
const BLOCK = "bg-paper";

function LambingLoading({ label, shape }: { label: string; shape: Shape }) {
  return (
    <ScreenMood
      mood={shape === "flow" ? "flow" : "petWorld"}
      className="flex animate-fade-in flex-col [animation-delay:300ms]"
    >
      <div role="status" aria-live="polite" className="sr-only">
        {label}
      </div>
      <div className="shrink-0 lg:mr-(--stage-inset) lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pb-28">
        <NameGhost size={shape === "room" ? "full" : "short"} />
      </div>
      <Panel as="section">
        {shape === "flow" && (
          <Skeleton className={cn(BLOCK, "mb-6 h-3 w-full rounded-full")} />
        )}
        <Skeleton className={cn(BLOCK, "h-11 w-3/5 rounded-[14px]")} />
        <Skeleton className={cn(BLOCK, "mt-3.5 h-4 w-4/5 rounded-full")} />
        <Skeleton className={cn(BLOCK, "mt-6 h-7 w-full rounded-full")} />
        <Skeleton className={cn(BLOCK, "mt-5 h-[62px] w-full rounded-2xl")} />
        <Skeleton className={cn(BLOCK, "mt-4 h-14 w-full rounded-2xl")} />
      </Panel>
    </ScreenMood>
  );
}

/**
 * The portrait's name and floor shadow without the pet, laid out exactly
 * as the portrait lays them out, so nothing moves when the page arrives:
 * the pet steps in and the name takes its colour.
 */
function NameGhost({ size }: { size: "full" | "short" }) {
  const pets = useLambing()?.pets ?? [];
  const { current } = useCurrentPet(pets);
  if (!current) return null;
  const letters = Math.max(current.name.length, 1);
  return (
    <div
      aria-hidden
      className="@container relative isolate flex flex-col items-center overflow-x-clip"
    >
      <p
        className={cn(
          "relative z-0 w-full text-center font-heading leading-[0.8] font-bold tracking-[-0.025em] whitespace-nowrap text-paper-deep select-none lg:[--name-max:min(24cqw,260px)]",
          size === "short" ? "[--name-max:19cqw]" : "[--name-max:28cqw]",
        )}
        style={{ fontSize: `min(var(--name-max), ${NAME_FILL / letters}cqw)` }}
      >
        {current.name}
      </p>
      {/* The pet's box, empty: the stage pet is 6:5. */}
      <div
        className={cn(
          "relative z-10 aspect-[6/5] max-w-none shrink-0",
          PORTRAIT_BOX[size],
        )}
      >
        <span className="absolute inset-x-[12%] bottom-[2%] h-[8%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(74_48_24/0.24),transparent)]" />
      </div>
    </div>
  );
}
