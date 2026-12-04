/*
 * Round chips, for picking one of a few things: choice pills, the pet
 * switcher, filters. One look everywhere: a 2px line border on white,
 * standing on a 2px solid edge that it presses into; when picked, an ube
 * border and edge with ube-ink text on the ube tint (7.8:1). Compose with
 * the state classes for the control: `peer-checked:` for radios,
 * `aria-pressed:` or `aria-current` for the rest. The focus ring sits 3px
 * out, clear of the picked border.
 */
export const CHIP =
  "edge depth-1 inline-flex h-10 items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-bold whitespace-nowrap";

/** A chip that isn't picked. */
export const CHIP_IDLE =
  "border-line bg-snow text-ink [--edge:var(--color-line-edge)]";

/** The picked chip. */
export const CHIP_PICKED =
  "border-ube bg-ube-tint text-ube-ink [--edge:var(--color-ube)]";

/** Focus for a chip that is itself the focusable element. */
export const CHIP_INTERACTIVE =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-3 focus-visible:outline-ube";

/**
 * The new look's chip, for a radio's `peer`: white with a paper rim;
 * picked, the ube tint with an ube ring and its tick (an icon child,
 * shown only when picked).
 */
export const LAMBING_CHIP =
  "inline-flex h-10 items-center gap-1.5 rounded-full bg-snow px-4 text-[15px] font-extrabold whitespace-nowrap text-ink shadow-[inset_0_0_0_1.5px_var(--color-paper-line)] peer-checked:bg-ube-tint peer-checked:text-ube-ink peer-checked:shadow-[inset_0_0_0_2px_var(--color-ube)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ube peer-focus-visible:outline-solid [&>svg]:hidden peer-checked:[&>svg]:block";
