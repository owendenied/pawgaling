import type { ReactNode } from "react";

/**
 * Each screen fades in as it arrives (240ms, opacity only), so moving
 * between places feels like one app rather than a page swap. Opacity
 * only keeps results calm; an emergency screen switches every animation
 * off (see the `[data-mood="emergency"]` rule in globals.css), so it is
 * still, and reduced motion gets the same plain fade.
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 animate-fade-in flex-col">{children}</div>;
}
