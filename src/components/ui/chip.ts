/*
 * Round chips, for picking one of a few things: choice pills, the pet
 * switcher, toggles. One look everywhere: a line border on white on a
 * thin solid edge, and when picked an ube border with ube-press text on
 * the ube tint (7.5:1). Compose with the state classes for the control:
 * `peer-checked:` for radios, `aria-pressed:` or `aria-current` for the
 * rest. The focus ring sits 3px out, clear of the picked border.
 */
export const CHIP =
  "inline-flex h-11 items-center rounded-full border-2 px-4 font-bold shadow-chip transition-transform duration-80 ease-out-strong motion-reduce:transition-none";

/** A chip that isn't picked. */
export const CHIP_IDLE = "border-line bg-card text-ink";

/** The picked chip. */
export const CHIP_PICKED = "border-ube bg-ube-tint text-ube-press";

/** Focus and press for a chip that is itself the focusable element. */
export const CHIP_INTERACTIVE =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-3 focus-visible:outline-ube active:scale-[0.97]";
