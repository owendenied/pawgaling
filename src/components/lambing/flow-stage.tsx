"use client";

import { createContext, use, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { Wordmark } from "@/components/brand/wordmark";
import { useScreenMood } from "@/components/design/screen-mood";
import { coatInk } from "@/lib/design/coat-ink";
import { MOOD_RULES } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

import { useLambing } from "./look-context";
import { PetPortrait } from "./pet-portrait";
import { useCurrentPet } from "./use-current-pet";

const SlotContext = createContext<HTMLElement | null>(null);

/**
 * A flow's stage on desktop: the paper left of the panel, with the
 * wordmark in its corner and the flow's pet standing in front of its
 * name. A step that has something to look at (the clip being filmed, the
 * body being tapped, a scanned card) puts it here with `FlowStage`, and
 * the pet steps off while it's shown. Phones have no stage: the step's
 * own column carries what it needs.
 *
 * The wordmark isn't a link here, so the only way out of a flow is its
 * close button (which asks first once something has been entered).
 */
export function FlowStageFrame({
  petId,
  ring = false,
  noPet = false,
  children,
}: {
  /** The flow's pet; the `pet` search parameter or the first pet if unset. */
  petId?: string;
  /** Stand the pet in the exam ring, while a check runs. */
  ring?: boolean;
  /** No pet stands here: the flow draws its whole stage (onboarding). */
  noPet?: boolean;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const pets = useLambing()?.pets ?? [];
  const { current } = useCurrentPet(pets, petId);
  const rules = MOOD_RULES[useScreenMood()];

  return (
    <SlotContext value={slot}>
      <div
        aria-hidden={!rules.avatar || undefined}
        className="fixed inset-y-0 right-(--stage-inset,0px) left-0 hidden lg:block"
      >
        <div className="absolute top-0 left-0 z-10 flex h-[84px] items-center px-8">
          <Wordmark className="text-[30px]" />
        </div>
        {/* Filled by a step's FlowStage; while it holds anything, the
            pet below steps off. */}
        <div ref={setSlot} data-flow-stage className="absolute inset-0" />
        {current && !noPet && (
          <div className="flex h-full flex-col justify-center pt-[84px] pb-28 [[data-flow-stage]:not(:empty)~&]:hidden">
            <PetPortrait
              pet={current}
              nameInk={coatInk(current.traits.coatPrimary)}
              heading={false}
              ring={ring}
            />
          </div>
        )}
      </div>
      {children}
    </SlotContext>
  );
}

/**
 * What a flow step shows on the stage instead of the pet: the evidence
 * being worked on, framed large on desktop. Phones see it in the step's
 * column (`inline`), or not at all when the step says so.
 *
 * The inline copy is always rendered and hidden from desktop with CSS,
 * so the first paint is right before scripts run; don't put anything
 * that must exist once (a live camera) in both.
 *
 * @param inline - Also show it in the step's column on phones.
 * @param blank - An empty white stage: the pet has left (an urgent sign
 *   was ticked).
 */
export function FlowStage({
  inline = true,
  blank = false,
  className,
  children,
}: {
  inline?: boolean;
  blank?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const slot = use(SlotContext);
  return (
    <>
      {inline && children && <div className="lg:hidden">{children}</div>}
      {slot &&
        createPortal(
          <div
            className={cn("absolute inset-0", blank && "bg-snow", className)}
          >
            {blank ? null : children}
          </div>,
          slot,
        )}
    </>
  );
}
