import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS, type PetAvatarTraits } from "@/components/avatar/types";
import {
  BanigMat,
  CapizWindow,
  Floor,
  WallPolaroid,
} from "@/components/home/room-art";
import { cn } from "@/lib/utils";

/**
 * The landing page's room: a photo pinned to the wall, and the pet it
 * became, standing on the banig. Everything is sized by the scene's own
 * width (cqw), so the picture is the same on a phone and on desktop.
 * Only the pet moves.
 */
export function LandingRoom({
  pet,
  className,
}: {
  pet: PetAvatarTraits;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "@container relative aspect-[588/540] overflow-hidden rounded-4xl bg-wall-light shadow-[0_6px_0_color-mix(in_srgb,var(--color-ink)_8%,transparent)]",
        className,
      )}
    >
      <CapizWindow
        sky="golden"
        className="absolute top-[8.2cqw] left-[9cqw] w-[40cqw]"
      />
      <WallPolaroid
        coat={pet.coatPrimary}
        caption="The photo"
        scene="portrait"
        className="absolute top-[10.9cqw] right-[9cqw] w-[19cqw] rotate-[5deg] [&_p]:text-[clamp(12px,2.2cqw,13px)]"
      />
      {/* The photo becomes the pet: a dashed arrow from one to the other. */}
      <svg
        viewBox="0 0 96 80"
        aria-hidden
        focusable="false"
        className="absolute top-[35.7cqw] right-[15.8cqw] w-[16.3cqw]"
      >
        <path
          d="M80 6 C60 30 40 40 14 62"
          fill="none"
          className="stroke-muted"
          strokeWidth="2.4"
          strokeDasharray="5 7"
          strokeLinecap="round"
        />
        <path
          d="M12 50 L12 66 L28 66"
          fill="none"
          className="stroke-muted"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <Floor className="absolute inset-x-0 bottom-0 h-[28.9cqw] w-full" />
      <BanigMat className="absolute bottom-[5.1cqw] left-1/2 w-[74.8cqw] -translate-x-1/2" />
      <PetAvatar
        {...pet}
        health={100}
        energy={90}
        mood={AVATAR_MOODS.happy}
        bandage={0}
        examined={false}
        aria-label="Bantay, a sample Aspin made from one photo, standing on a banig mat"
        className="absolute bottom-[8.8cqw] left-1/2 w-[51cqw] -translate-x-[56%]"
      />
    </div>
  );
}
