"use client";

import { X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import {
  usePetState,
  type PetStateInput,
} from "@/components/avatar/use-pet-state";
import {
  useMoodTransition,
  useScreenMood,
} from "@/components/design/screen-mood";
import { useSound } from "@/components/design/use-sound";
import { MOOD_RULES } from "@/lib/design/moods";
import type { Sky } from "@/lib/format/time-of-day";
import type { Keepsake } from "@/lib/recovery/keepsakes";
import { cn } from "@/lib/utils";

import { HomePet } from "./home-pet";
import { HomeRoom } from "./home-room";
import {
  WallPolaroid,
  bowlFromEating,
  roomLightingAt,
  roomLightingFromSky,
  type BowlState,
  type KeepsakeLinks,
  type RoomLighting,
} from "./room-art";
import { useTodayCheck } from "./today-check";

// Every third tap the pet jumps for joy instead of a small hop.
const CHEER_EVERY = 3;

const FOCUS_RING =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/** A small drawn heart, in the place icons' rounded style. */
function Heart({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className={className}
    >
      <path
        d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10z"
        className="fill-ube"
      />
      <path
        d="M8.2 9.6a2 2 0 0 1 1.9-1.4"
        fill="none"
        className="stroke-white"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

/**
 * Side-by-side preview inside the stage comparing the pet's profile photo
 * with its living twin, without altering the stage avatar's accessible label.
 */
function PhotoComparePopover({
  id,
  petName,
  coat,
  profilePhotoUrl,
  avatarHref,
  input,
  reduce,
  onClose,
}: {
  id: string;
  petName: string;
  coat: string;
  profilePhotoUrl?: string | null;
  avatarHref: string;
  input: PetStateInput;
  reduce: boolean;
  onClose: () => void;
}) {
  const transition = useMoodTransition("snappy");
  const avatarState = usePetState(input);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = Boolean(profilePhotoUrl) && failedUrl !== profilePhotoUrl;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <motion.div
      id={id}
      role="dialog"
      aria-label={`Compare ${petName} with photo`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
      transition={reduce ? { duration: 0.12 } : transition}
      className="absolute inset-x-3 top-[4.75rem] z-20 mx-auto max-w-[336px] rounded-card border-2 border-line bg-snow p-3.5 shadow-float md:inset-x-auto md:right-6 md:w-[320px] lg:top-6"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-heading text-[16px] font-semibold text-ink">
          Photo &amp; living twin
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo comparison"
          className={cn(
            "flex size-8 press items-center justify-center rounded-xl text-muted hover:bg-cloud hover:text-ink",
            FOCUS_RING,
          )}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <figure className="flex flex-col items-center gap-1.5">
          <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-2 border-line bg-cloud">
            {showPhoto ? (
              // Signed Supabase URLs expire, so keep a plain <img>.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profilePhotoUrl ?? undefined}
                alt={`${petName}'s profile photo`}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full object-cover"
                onError={() => setFailedUrl(profilePhotoUrl ?? null)}
                ref={(image) => {
                  if (image?.complete && image.naturalWidth === 0) {
                    setFailedUrl(profilePhotoUrl ?? null);
                  }
                }}
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center p-2 text-center">
                <WallPolaroid
                  coat={coat}
                  caption="No photo yet"
                  scene="portrait"
                  decorative
                  className="w-20 shadow-none"
                />
              </div>
            )}
          </div>
          <figcaption className="type-caption text-muted">Photo</figcaption>
        </figure>

        <figure className="flex flex-col items-center gap-1.5">
          {/* Hidden from screen readers so HomePet keeps the one avatarLabel. */}
          <div
            aria-hidden
            className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-2 border-line bg-wall-light p-2"
          >
            <PetAvatar {...avatarState} aria-label="" className="w-full" />
          </div>
          <figcaption className="type-caption text-muted">
            Living twin
          </figcaption>
        </figure>
      </div>

      <div className="mt-3 flex items-center justify-between border-t-2 border-line pt-2.5">
        <Link
          href={avatarHref}
          className={cn(
            "rounded-lg px-1 py-0.5 text-[14px] font-bold text-ube-ink underline-offset-4 hover:underline",
            FOCUS_RING,
          )}
        >
          Edit {petName}&apos;s look
        </Link>
        <button
          type="button"
          onClick={onClose}
          className={cn(
            "rounded-lg px-2 py-1 text-[13px] font-bold text-muted hover:text-ink",
            FOCUS_RING,
          )}
        >
          Done
        </button>
      </div>
    </motion.div>
  );
}

/**
 * Home's stage: the pet's own room with no frame around it (`HomeRoom`:
 * the wall and floor in the Manila light, the capiz window with earned
 * keepsakes on its sill, the pet's photo, the food bowl and the banig).
 * It is a size container, so the pieces keep their places at any width
 * and height. On phones and tablets it runs up behind the top bar
 * (`data-room-bleed`) and a canvas sheet edge rises over its foot; from
 * 1280px it fills the height beside the side panel.
 *
 * The pet never talks. A tap answers at once with its body: it crouches
 * on press and hops when released (up in 160ms easing out, down in 120ms
 * accelerating, then a quick settle), a drawn ube heart rises and fades
 * on its own layer, and every third tap it jumps for joy. With reduced
 * motion it doesn't hop and the hearts only fade. In emergency mode the
 * room and avatar both step aside.
 */
export function PetStage({
  sky,
  lighting,
  nowIso,
  profilePhotoUrl,
  bowl,
  bowlHref,
  onBowlTap,
  keepsakes,
  keepsakeLinks,
  onKeepsakeTap,
  plate,
  topRight,
  className,
  ...input
}: PetStateInput & {
  sky: Sky;
  /** Four-part Manila-time ambient light; derived from `nowIso` or `sky` when omitted. */
  lighting?: RoomLighting;
  /** Server ISO timestamp so SSR and hydration resolve the same Manila light. */
  nowIso?: string;
  /** Profile photo URL ONLY (never a check or wound photo). */
  profilePhotoUrl?: string | null;
  /** Food bowl level driven by today's daily check or latest check-in. */
  bowl?: BowlState | null;
  /** Destination when tapping the food bowl. */
  bowlHref?: string;
  /** Optional handler when tapping the food bowl. */
  onBowlTap?: () => void;
  /** Earned keepsakes to display on the wall shelf. */
  keepsakes?: readonly string[];
  /** Link destinations per keepsake (opens that recovery's recap/plan). */
  keepsakeLinks?: KeepsakeLinks;
  /** Optional handler when tapping a keepsake. */
  onKeepsakeTap?: (keepsake: Keepsake) => void;
  /** The greeting and the room's title, set on the wall. */
  plate?: ReactNode;
  topRight?: ReactNode;
  className?: string;
}) {
  const rules = MOOD_RULES[useScreenMood()];
  // Subscribe to today's daily check so answering it updates the food bowl immediately.
  const { today } = useTodayCheck();
  const name = input.pet.name;
  const reduce = useReducedMotionConfig() ?? false;
  const body = useAnimationControls();
  const settle = useMoodTransition("snappy");
  const taps = useRef(0);
  const petButton = useRef<HTMLButtonElement>(null);
  const [cheer, setCheer] = useState(0);
  const [hearts, setHearts] = useState<{ key: number; side: number }[]>([]);
  const [comparing, setComparing] = useState(false);
  const compareId = useId();
  const play = useSound();

  if (!rules.avatar) return null;

  const resolvedToday = today ?? input.today;
  const resolvedBowl: BowlState | null | undefined =
    bowl === null
      ? null
      : today
        ? bowlFromEating(today.eating)
        : (bowl ??
          (input.today ? bowlFromEating(input.today.eating) : undefined));
  const resolvedLighting =
    lighting ??
    (nowIso ? roomLightingAt(new Date(nowIso)) : roomLightingFromSky(sky));
  const avatarHref = `/settings/pets/${input.pet.id}/avatar`;

  // The Rive pet answers the pointer inside its own scene (a poke hop, a
  // head pat, walking where the floor is clicked), so the drawn pet's hop
  // and squash would only fight it.
  const riveDraws = () =>
    petButton.current?.querySelector('[data-renderer="rive"]') != null;

  async function pet(byPointer: boolean) {
    taps.current += 1;
    const tap = taps.current;
    // Each heart keeps the side it was born on, so removing an old one
    // never moves the others mid-flight.
    setHearts((current) => [
      ...current.slice(-3),
      { key: Date.now(), side: tap % 2 },
    ]);
    // A tap or click already reached the Rive scene; a key press didn't.
    if (riveDraws() && byPointer) {
      play("tap");
      return;
    }
    play(tap % CHEER_EVERY === 0 ? "cheer" : "tap");
    if (tap % CHEER_EVERY === 0) {
      // The jump is the avatar's own; the body settles back onto the mat.
      void body.start({ y: 0, scaleX: 1, scaleY: 1, transition: settle });
      setCheer((count) => count + 1);
      return;
    }
    if (reduce || riveDraws()) {
      void body.start({
        y: 0,
        scaleX: 1,
        scaleY: 1,
        transition: { duration: 0 },
      });
      return;
    }
    // A hop with gravity, under half a second: up fast and easing out,
    // down accelerating, a small squash on landing, then a quick settle.
    // A newer tap takes over; a stale chain stops instead of leaving the
    // pet in the air.
    const still = () => taps.current === tap;
    await body.start({
      y: -22,
      scaleX: 0.97,
      scaleY: 1.04,
      transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] },
    });
    if (!still()) return;
    await body.start({
      y: 0,
      scaleX: 1.04,
      scaleY: 0.95,
      transition: { duration: 0.12, ease: [0.55, 0, 1, 0.45] },
    });
    if (!still()) return;
    await body.start({ scaleX: 1, scaleY: 1, transition: settle });
  }

  return (
    <section
      aria-label={`${name}'s room`}
      // The Rive pet takes pointer events from anywhere in its room.
      data-pet-room
      // Lets the phone's top bar clear while the room is behind it.
      data-room-bleed
      data-lighting={resolvedLighting}
      data-room-light={resolvedLighting}
      className={cn(
        "[container-type:size] relative isolate overflow-hidden bg-(--room-wall)",
        className,
      )}
    >
      <HomeRoom
        sky={sky}
        petName={name}
        photoUrl={profilePhotoUrl}
        comparing={comparing}
        compareId={compareId}
        onCompare={() => setComparing((open) => !open)}
        bowl={resolvedBowl}
        bowlHref={bowlHref}
        onBowlTap={onBowlTap}
        keepsakes={keepsakes}
        keepsakeLinks={keepsakeLinks}
        onKeepsakeTap={onKeepsakeTap}
      />

      {/* Below the phone's top bar, which the room runs up behind; from
          1024px there is no top bar. */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 px-4 pt-[4.5rem] md:px-6 lg:px-8 lg:pt-7">
        <div className="min-w-0">{plate}</div>
        {topRight && <div className="shrink-0">{topRight}</div>}
      </div>

      {/* The canvas below rises over the room's foot like a sheet, so the
          room has no bottom edge of its own. Beside the panel (1280px+)
          the room fills the screen's height instead. */}
      <div
        aria-hidden
        className="absolute inset-x-0 -bottom-px z-[7] h-7 rounded-t-stage bg-canvas xl:hidden"
      />

      <AnimatePresence>
        {comparing && (
          <PhotoComparePopover
            id={compareId}
            petName={name}
            coat={input.pet.traits.coatPrimary}
            profilePhotoUrl={profilePhotoUrl}
            avatarHref={avatarHref}
            input={{ ...input, today: resolvedToday }}
            reduce={reduce}
            onClose={() => setComparing(false)}
          />
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(1.75rem+5cqh)] z-[6] flex justify-center xl:bottom-[7cqh]">
        <motion.button
          ref={petButton}
          type="button"
          // detail is 0 when a key pressed the button.
          onClick={(event) => void pet(event.detail > 0)}
          onPointerDown={() => {
            // Anticipation: a quick crouch before the hop.
            if (!reduce && !riveDraws()) {
              void body.start({
                scaleX: 1.04,
                scaleY: 0.95,
                transition: { duration: 0.08, ease: [0.23, 1, 0.32, 1] },
              });
            }
          }}
          animate={body}
          aria-label={`Pet ${name}`}
          className="pointer-events-auto relative w-[50cqw] max-w-[420px] origin-bottom cursor-pointer rounded-[40%] outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid md:w-[30cqw] xl:w-[50cqw]"
        >
          <HomePet {...input} cheer={cheer} className="w-full" />
        </motion.button>
        {/* Hearts rise over the pet and fade: a reaction, never words.
            Their own layer, so they don't squash and hop with the body. */}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-[22cqw] left-1/2 h-[12cqw] w-[40cqw] -translate-x-1/2 md:bottom-[14cqw] md:h-[8cqw] md:w-[26cqw] xl:bottom-[22cqw] xl:h-[12cqw] xl:w-[40cqw]"
        >
          <AnimatePresence>
            {hearts.map(({ key, side }) => (
              <motion.span
                key={key}
                initial={{ opacity: 0, y: 0, scale: 0.6 }}
                animate={{
                  opacity: [0, 1, 0],
                  y: reduce ? 0 : -56,
                  scale: 1,
                }}
                transition={{ duration: 0.75, ease: [0.23, 1, 0.32, 1] }}
                onAnimationComplete={() =>
                  setHearts((current) =>
                    current.filter((item) => item.key !== key),
                  )
                }
                className="absolute bottom-0 w-[11cqw] max-w-[60px] md:w-[7cqw] xl:w-[11cqw]"
                style={{ left: side === 0 ? "18%" : "56%" }}
              >
                <Heart className="w-full" />
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
