"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

/*
 * The flow keeps one FlowShell mounted for every step, so the progress bar
 * slides between steps instead of being redrawn. Each step still owns its
 * buttons (their state lives in the step), so it hands them to the shell's
 * footer through a portal. `undefined` means there's no shell at all (a
 * step rendered on its own, as in unit tests): the buttons then sit under
 * the step. `null` means the shell's slot isn't on the page yet.
 */
const FooterSlot = createContext<HTMLElement | null | undefined>(undefined);

export const FooterSlotProvider = FooterSlot;

/**
 * A step's footer buttons. DOM order is Back, then the main action: the
 * shell's footer is a reversed column on phones (the main action on top)
 * and a row from 768px (Back on the left).
 */
export function StepFooter({ children }: { children: ReactNode }) {
  const slot = useContext(FooterSlot);
  if (slot === undefined) {
    return <div className="mt-8 flex flex-col-reverse gap-3">{children}</div>;
  }
  if (slot === null) return null;
  return createPortal(children, slot);
}

/*
 * The shell's footer sizes its direct children, but a portal's buttons sit
 * one level down (inside a `display: contents` slot), so they size
 * themselves: full width on phones, at least 160px from 768px, and the
 * main action pushed right when it's alone.
 */
export const FOOTER_BUTTON = "w-full md:w-auto md:min-w-40";
export const FOOTER_PRIMARY = cn(FOOTER_BUTTON, "md:ml-auto");
