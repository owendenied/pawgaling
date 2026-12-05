"use client";

import { motion, useIsPresent } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ScreenMood, useMoodTransition } from "@/components/design/screen-mood";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { enter } from "@/lib/design/motion";
import type { ScreenMood as Mood } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

/**
 * +1 when the flow moves forward, -1 when it goes back, and 0 before it
 * has moved: the first question is already there when the page loads, so
 * it doesn't wait for scripts to fade in.
 */
const DirectionContext = createContext<1 | -1 | 0>(0);

interface FlowShellProps {
  /** Where the close button goes. */
  closeHref: string;
  /** The close button's accessible name, such as "Close the check". */
  closeLabel?: string;
  /**
   * When set, closing asks first, because something has been entered.
   * The text of that question.
   */
  confirmClose?: { title: string; description: string; leave?: string };
  /** Steps done and the total, for the bar. Omit for a single screen. */
  progress?: { value: number; max: number; label?: string };
  /** A small thing at the end of the top bar, such as the pet's name. */
  aside?: ReactNode;
  /**
   * Goes back a step. Shown as an arrow beside the close button, so the
   * bottom bar keeps one main button where the thumb rests.
   */
  onBack?: () => void;
  /** The bottom bar's buttons: Back and the one main action. */
  footer?: ReactNode;
  /** "flow" for questions; "petWorld" for the reveal and celebrations. */
  mood?: Mood;
  /** Widens the desktop column for split views such as the avatar editor. */
  wide?: boolean;
  children: ReactNode;
}

/**
 * The guided flow screen: a close button and a thick progress bar on top,
 * one question in a centred 600px column, and a bottom bar with a
 * hairline above it holding the main button, as wide as the column. While it's on screen the app's navigation hides (the
 * `in-flow:` variant reads `data-flow-shell`).
 */
export function FlowShell({
  closeHref,
  closeLabel = "Close",
  confirmClose,
  progress,
  aside,
  onBack,
  footer,
  mood = "flow",
  wide = false,
  children,
}: FlowShellProps) {
  // Which way the flow last moved, worked out while rendering (not in an
  // effect) so the new question already knows which side to enter from.
  const value = progress?.value ?? 0;
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState<1 | -1 | 0>(0);
  if (value !== previous) {
    setDirection(value > previous ? 1 : -1);
    setPrevious(value);
  }

  return (
    <ScreenMood mood={mood} className="flex flex-col">
      <div data-flow-shell className="flex min-h-dvh flex-1 flex-col">
        <header className="sticky top-0 z-30 bg-snow/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
          {/* The bar lines up with the question's column, so close,
              progress and the answers share one left edge on desktop. */}
          <div
            className={cn(
              "mx-auto flex h-16 w-full items-center gap-3 px-3 md:h-20 md:px-4",
              wide ? "max-w-[680px] lg:max-w-[980px]" : "max-w-[680px]",
            )}
          >
            <CloseButton
              href={closeHref}
              label={closeLabel}
              confirm={confirmClose}
            />
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon" }),
                  "-ml-2 shrink-0 text-muted hover:text-ink",
                )}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="size-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            )}
            {progress ? (
              <Progress
                value={progress.value}
                max={progress.max}
                label={progress.label ?? "Progress"}
                startSliver
                valueText={`Step ${Math.min(progress.value + 1, progress.max)} of ${progress.max}`}
                className="flex-1"
              />
            ) : (
              <span className="flex-1" />
            )}
            {aside && <div className="shrink-0">{aside}</div>}
          </div>
        </header>

        <DirectionContext value={direction}>
          <div
            className={cn(
              "mx-auto flex w-full flex-1 flex-col px-4 pt-4 pb-8 md:pt-8",
              wide ? "max-w-[600px] lg:max-w-[980px]" : "max-w-[600px]",
            )}
          >
            {children}
          </div>
        </DirectionContext>

        {footer && <FlowFooter wide={wide}>{footer}</FlowFooter>}
      </div>
    </ScreenMood>
  );
}

/**
 * The bottom bar: the question's column width, with a hairline above it.
 * One button fills the column on every screen, so it's the same place
 * and size from phone to desktop; two share a row from 768px.
 */
export function FlowFooter({
  wide = false,
  children,
}: {
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-30 border-t border-line bg-snow/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div
        className={cn(
          "mx-auto flex w-full flex-col-reverse gap-3 px-4 py-4 md:flex-row md:items-center md:py-5 [&>*]:w-full md:[&>*]:flex-1",
          wide ? "max-w-[632px] lg:max-w-[980px]" : "max-w-[632px]",
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * One question: its heading (Fredoka 26/32), an optional line under it,
 * and its answers. A new `stepKey` slides the question in from the side
 * the owner is heading (mirrored going back; a fade with reduced motion)
 * and moves focus to its heading. Inside an `AnimatePresence`
 * (mode "wait") the old question slides out first, in 150ms.
 */
export function FlowQuestion({
  stepKey,
  title,
  description,
  focusOnMount = true,
  children,
  className,
}: {
  stepKey: string | number;
  title: ReactNode;
  description?: ReactNode;
  focusOnMount?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const direction = useContext(DirectionContext);
  const transition = useMoodTransition("gentle");
  // While it slides out, the old question can't be tapped or read: a
  // quick tap would otherwise answer the step that's leaving.
  const present = useIsPresent();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) heading.current?.focus({ preventScroll: true });
  }, [stepKey, focusOnMount]);

  return (
    <motion.section
      key={stepKey}
      inert={!present}
      aria-hidden={!present || undefined}
      initial={
        direction === 0
          ? false
          : { ...enter.stepIn.hidden, x: enter.stepIn.hidden.x * direction }
      }
      animate={enter.stepIn.shown}
      // Leaves faster than the next question arrives, towards where the
      // owner came from; needs an AnimatePresence around the steps.
      exit={{
        ...enter.stepIn.gone,
        x: enter.stepIn.gone.x * (direction || 1),
        transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] },
      }}
      transition={transition}
      className={cn("flex flex-col gap-6", className)}
    >
      <div>
        <h1
          ref={heading}
          tabIndex={-1}
          className="type-question text-ink outline-hidden"
        >
          {title}
        </h1>
        {description && <div className="mt-2 type-body">{description}</div>}
      </div>
      {children}
    </motion.section>
  );
}

function CloseButton({
  href,
  label,
  confirm,
}: {
  href: string;
  label: string;
  confirm?: FlowShellProps["confirmClose"];
}) {
  const router = useRouter();
  const icon = (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-7"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
  const classes = cn(
    buttonVariants({ variant: "ghost", size: "icon" }),
    "shrink-0 text-muted hover:text-ink",
  );

  if (!confirm) {
    return (
      <Link href={href} aria-label={label} className={classes}>
        {icon}
      </Link>
    );
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger aria-label={label} className={classes}>
        {icon}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
          <AlertDialogDescription>{confirm.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep going</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => router.push(href)}
          >
            {confirm.leave ?? "Leave"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
