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
import { FlowStage, FlowStageFrame } from "@/components/lambing/flow-stage";
import { useLambing } from "@/components/lambing/look-context";
import { useCurrentPet } from "@/components/lambing/use-current-pet";
import { PetPhoto } from "@/components/pets/pet-photo";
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
  /**
   * The new look only: the flow's pet, for its face in the header and
   * the stage beside the panel. Without it the `pet` search parameter
   * (or the first pet) stands on the stage.
   */
  petId?: string;
  /**
   * The new look only: an urgent sign is ticked, so the pet steps aside.
   * The stage goes blank white and the header shows the name alone.
   */
  petAway?: boolean;
  /** The new look only: the check is running, so the pet stands in the exam ring. */
  examining?: boolean;
  /**
   * The new look only: one chevron at the start of the header goes back
   * a step (`onBack`), or out of the flow where there's no step before.
   * For onboarding, whose steps are a path rather than a form.
   */
  chevron?: boolean;
  /**
   * The new look only: no pet stands on the stage, because the flow is
   * making one (onboarding draws its own stage).
   */
  noPet?: boolean;
  children: ReactNode;
}

/**
 * The guided flow screen: a close button and a thick progress bar on top,
 * one question in a centred 600px column, and a bottom bar with a
 * hairline above it holding the main button, as wide as the column. While it's on screen the app's navigation hides (the
 * `in-flow:` variant reads `data-flow-shell`).
 *
 * In the new look the same flow stands beside the pet instead (see
 * `LambingFlow`).
 */
export function FlowShell(props: FlowShellProps) {
  const lambing = useLambing();
  return lambing ? <LambingFlow {...props} /> : <ClassicFlow {...props} />;
}

/**
 * Which way the flow last moved, worked out while rendering (not in an
 * effect) so the new question already knows which side to enter from.
 */
function useDirection(value: number) {
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState<1 | -1 | 0>(0);
  if (value !== previous) {
    setDirection(value > previous ? 1 : -1);
    setPrevious(value);
  }
  return direction;
}

function ClassicFlow({
  closeHref,
  closeLabel = "Close",
  confirmClose,
  progress,
  aside,
  onBack,
  footer,
  mood = "flow",
  children,
}: FlowShellProps) {
  const direction = useDirection(progress?.value ?? 0);

  return (
    <ScreenMood mood={mood} className="flex flex-col">
      <div data-flow-shell className="flex min-h-dvh flex-1 flex-col">
        <header className="sticky top-0 z-30 bg-snow/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
          {/* The bar lines up with the question's column, so close,
              progress and the answers share one left edge on desktop. */}
          <div className="mx-auto flex h-16 w-full max-w-[680px] items-center gap-3 px-3 md:h-20 md:px-4">
            <CloseButton
              href={closeHref}
              label={closeLabel}
              confirm={confirmClose}
            />
            {onBack && <BackButton onBack={onBack} />}
            <FlowProgress progress={progress} />
            {aside && <div className="shrink-0">{aside}</div>}
          </div>
        </header>

        <DirectionContext value={direction}>
          <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col px-4 pt-4 pb-8 md:pt-8">
            {children}
          </div>
        </DirectionContext>

        {footer && <FlowFooter>{footer}</FlowFooter>}
      </div>
    </ScreenMood>
  );
}

/**
 * A flow in the new look: the pet (or what the step is looking at) on
 * the stage, and the question in the white panel beside it on desktop.
 * Phones get the question on the paper under a header of close, back,
 * the progress bar and the pet's face, with the main button fixed at the
 * bottom over a fade of paper.
 */
function LambingFlow({
  closeHref,
  closeLabel = "Close",
  confirmClose,
  progress,
  aside,
  onBack,
  footer,
  mood = "flow",
  petId,
  petAway = false,
  examining = false,
  chevron = false,
  noPet = false,
  children,
}: FlowShellProps) {
  const direction = useDirection(progress?.value ?? 0);
  const faces = useLambing()?.faces ?? [];
  const { current } = useCurrentPet(faces, petId);
  const face = petId ? current : null;

  return (
    <ScreenMood mood={mood} className="flex flex-col">
      <FlowStageFrame petId={petId} ring={examining} noPet={noPet}>
        <section
          data-flow-shell
          data-stage-panel
          aria-label={progress?.label}
          className="flex min-h-dvh flex-1 flex-col lg:fixed lg:top-4 lg:right-4 lg:bottom-4 lg:min-h-0 lg:w-[452px] lg:flex-none lg:overflow-y-auto lg:overscroll-contain lg:rounded-[32px] lg:bg-snow lg:shadow-[0_34px_70px_-30px_rgb(43_40_64/0.35)]"
        >
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-paper/92 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:h-[76px] lg:bg-snow/94 lg:pt-0 lg:pr-[30px] lg:pl-[18px]">
            {chevron && onBack ? (
              <BackButton onBack={onBack} first />
            ) : (
              <CloseButton
                href={closeHref}
                label={closeLabel}
                confirm={confirmClose}
                chevron={chevron}
              />
            )}
            {!chevron && onBack && <BackButton onBack={onBack} />}
            <FlowProgress
              progress={progress}
              current
              className="mx-1 h-3 bg-paper-line"
            />
            {face ? (
              <span className="flex max-w-32 shrink-0 items-center gap-2 font-heading text-[16px] font-semibold text-ink">
                {!petAway && (
                  <PetPhoto
                    species={face.species}
                    photoUrl={face.photoUrl}
                    coat={face.coat}
                    traits={face.traits}
                    size={28}
                    className="rounded-full ring-2 ring-snow"
                  />
                )}
                <span className="truncate">{face.name}</span>
              </span>
            ) : (
              aside && <div className="shrink-0">{aside}</div>
            )}
          </header>
          {petAway && <FlowStage blank inline={false} />}

          <DirectionContext value={direction}>
            <div
              className={cn(
                "flex flex-1 flex-col px-5 pt-5 lg:px-8",
                footer
                  ? "pb-[calc(10.5rem+env(safe-area-inset-bottom))] lg:pb-0"
                  : "pb-10 lg:pb-8",
              )}
            >
              {children}
            </div>
          </DirectionContext>

          {footer && (
            <div className="fixed inset-x-0 bottom-0 z-30 flex flex-col-reverse gap-3 bg-linear-to-b from-paper/0 to-paper to-30% px-5 pt-3.5 pb-[calc(1.125rem+env(safe-area-inset-bottom))] lg:sticky lg:mt-6 lg:from-snow/0 lg:to-snow lg:to-[28%] lg:px-8 lg:pt-[18px] lg:pb-7 [&>*]:w-full [&>.contents>*]:w-full">
              {footer}
            </div>
          )}
        </section>
      </FlowStageFrame>
    </ScreenMood>
  );
}

/** A chevron pointing back. */
function Chevron() {
  return (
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
  );
}

function BackButton({
  onBack,
  first = false,
}: {
  onBack: () => void;
  /** First in the header, where the close button would be. */
  first?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Back"
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "shrink-0 text-muted hover:text-ink",
        !first && "-ml-2",
      )}
    >
      <Chevron />
    </button>
  );
}

function FlowProgress({
  progress,
  className,
  current = false,
}: {
  progress: FlowShellProps["progress"];
  className?: string;
  /**
   * The new look: a flat bar that fills to the end of the step being
   * answered.
   */
  current?: boolean;
}) {
  if (!progress) return <span className="flex-1" />;
  return (
    <Progress
      value={
        current ? Math.min(progress.value + 1, progress.max) : progress.value
      }
      max={progress.max}
      label={progress.label ?? "Progress"}
      startSliver
      shine={!current}
      valueText={`Step ${Math.min(progress.value + 1, progress.max)} of ${progress.max}`}
      className={cn("flex-1", className)}
    />
  );
}

/**
 * The bottom bar: the question's column width, with a hairline above it.
 * One button fills the column on every screen, so it's the same place
 * and size from phone to desktop; two share a row from 768px.
 */
export function FlowFooter({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-30 border-t border-line bg-snow/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[632px] flex-col-reverse gap-3 px-4 py-4 md:flex-row md:items-center md:py-5 [&>*]:w-full md:[&>*]:flex-1">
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
  chevron = false,
}: {
  href: string;
  label: string;
  confirm?: FlowShellProps["confirmClose"];
  /** Drawn as a back chevron: leaving is the step before the first. */
  chevron?: boolean;
}) {
  const router = useRouter();
  const icon = chevron ? (
    <Chevron />
  ) : (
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
