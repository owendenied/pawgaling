import { Video } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/utils";

const CORNER = "absolute size-[34px] border-4 border-white opacity-95";

/**
 * How a clip should look, before the owner films one: a frame from the
 * demo dog's walk, filmed from the side, inside viewfinder corners. It's
 * an example, not the owner's pet, and says so in its alt text.
 */
export function FilmExample({ className }: { className?: string }) {
  return (
    <figure
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-[26px] bg-ink",
        className,
      )}
    >
      <Image
        src="/check/film-from-the-side.jpg"
        alt="Example: a dog filmed from the side as it walks across the floor"
        fill
        // It is what the step looks at, so it loads at once.
        loading="eager"
        sizes="(min-width: 1024px) 760px, 100vw"
        className="object-cover opacity-90"
      />
      <span
        aria-hidden
        className={cn(
          CORNER,
          "top-4 left-4 rounded-tl-xl border-r-0 border-b-0",
        )}
      />
      <span
        aria-hidden
        className={cn(
          CORNER,
          "top-4 right-4 rounded-tr-xl border-b-0 border-l-0",
        )}
      />
      <span
        aria-hidden
        className={cn(
          CORNER,
          "bottom-4 left-4 rounded-bl-xl border-t-0 border-r-0",
        )}
      />
      <span
        aria-hidden
        className={cn(
          CORNER,
          "right-4 bottom-4 rounded-br-xl border-t-0 border-l-0",
        )}
      />
      <figcaption className="absolute top-[18px] left-1/2 flex h-[34px] -translate-x-1/2 items-center gap-2 rounded-full bg-white/95 px-3.5 font-heading text-[15px] font-semibold whitespace-nowrap text-ink">
        <Video aria-hidden className="size-[18px]" />
        Film from the side
      </figcaption>
    </figure>
  );
}
