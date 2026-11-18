/**
 * Like `setTimeout`, but only counts time while the page is visible.
 *
 * A hidden tab draws no WebGL frames. Without this, a 3D pet that loads
 * while the owner is in another app would run out its wait, and the page
 * would keep the drawn pet for good, though nothing was wrong.
 *
 * @param callback - Runs once, after `ms` of visible time.
 * @param ms - How many visible milliseconds to wait.
 * @returns A function that cancels the wait.
 */
export function visibleTimeout(callback: () => void, ms: number): () => void {
  let remaining = ms;
  let startedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const start = () => {
    if (timer !== undefined || document.hidden) return;
    startedAt = Date.now();
    timer = setTimeout(() => {
      timer = undefined;
      cancel();
      callback();
    }, remaining);
  };
  const pause = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    remaining -= Date.now() - startedAt;
  };
  const onVisibility = () => (document.hidden ? pause() : start());
  const cancel = () => {
    pause();
    document.removeEventListener("visibilitychange", onVisibility);
  };

  document.addEventListener("visibilitychange", onVisibility);
  start();
  return cancel;
}
