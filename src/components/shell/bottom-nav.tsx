"use client";

import { motion } from "motion/react";
import Link from "next/link";

import { useMoodTransition } from "@/components/design/screen-mood";
import { CheckPlaceIcon } from "@/components/icons/place-icons";
import { cn } from "@/lib/utils";

import { PHONE_NAV, type NavItem } from "./nav-items";
import { useCurrentNav } from "./use-current-nav";

const TAB =
  "group relative flex h-full w-full flex-col items-center justify-center gap-0.5 text-[13px] font-bold text-muted outline-hidden focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-solid focus-visible:outline-ube aria-[current=page]:text-ube-ink emergency:aria-[current=page]:text-ink";

function Tab({
  item,
  current,
  onPress,
}: {
  item: NavItem;
  current: boolean;
  onPress: () => void;
}) {
  const Icon = item.icon;
  const slide = useMoodTransition("snappy");
  return (
    <li>
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        onClick={onPress}
        className={TAB}
      >
        <span className="relative flex h-8 w-14 items-center justify-center [--icon-knockout:var(--color-ube-tint)] emergency:[--icon-knockout:var(--color-cloud)]">
          {current && (
            // One pill that slides between tabs, so the move reads as the
            // same place indicator travelling, not two separate states.
            <motion.span
              layoutId="bottom-nav-pill"
              transition={slide}
              aria-hidden
              className="absolute inset-0 rounded-full bg-ube-tint emergency:bg-cloud"
            />
          )}
          <Icon
            filled={current}
            className="relative size-6 transition-transform duration-100 ease-out-strong group-active:scale-90 reduce-motion:transition-none"
          />
        </span>
        {item.label}
      </Link>
    </li>
  );
}

/**
 * The bottom bar on phones and tablets: a white bar floating off the
 * screen's edges, with four places and the raised Check in the middle,
 * where the thumb rests. The current place gets a filled icon on a
 * sliding ube-tint pill; in an emergency the bar steps back to ink and
 * grey so "Go to a vet now" is the one clear action.
 */
export function BottomNav() {
  const { isCurrent, press } = useCurrentNav();
  const { start, raised, end } = PHONE_NAV;
  const raisedCurrent = isCurrent(raised);

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] lg:hidden print:hidden in-flow:hidden"
    >
      {/* A floating bar: white, off the screen's edges, with the one
          float shadow, so the content runs underneath it to the bottom.
          Only the bar takes taps; the gap around it passes them through. */}
      <ul className="pointer-events-auto mx-auto grid h-[68px] max-w-[440px] grid-cols-5 rounded-[28px] bg-snow/95 px-1 shadow-float ring-1 ring-ink/5 backdrop-blur-xl emergency:shadow-none emergency:ring-line">
        {start.map((item) => (
          <Tab
            key={item.href}
            item={item}
            current={isCurrent(item)}
            onPress={() => press(item)}
          />
        ))}
        <li>
          <Link
            href={raised.href}
            aria-current={raisedCurrent ? "page" : undefined}
            onClick={() => press(raised)}
            className="group -mt-6 flex flex-col items-center gap-1 text-[13px] font-bold text-ink outline-hidden aria-[current=page]:text-ube-ink emergency:mt-0 emergency:justify-center emergency:pt-2 emergency:text-muted emergency:aria-[current=page]:text-ink"
          >
            <span
              className={cn(
                "flex size-[60px] edge items-center justify-center rounded-full bg-ube text-white [--edge:var(--color-ube-edge)] depth-2",
                "group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-ube group-focus-visible:outline-solid",
                "emergency:size-8 emergency:bg-transparent emergency:text-current emergency:[--edge:transparent]",
              )}
            >
              <CheckPlaceIcon
                className="size-7 emergency:size-6"
                strokeWidth={2.4}
              />
            </span>
            {raised.label}
          </Link>
        </li>
        {end.map((item) => (
          <Tab
            key={item.href}
            item={item}
            current={isCurrent(item)}
            onPress={() => press(item)}
          />
        ))}
      </ul>
    </nav>
  );
}
