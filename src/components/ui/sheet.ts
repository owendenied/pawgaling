/*
 * A small sheet over the screen: a bottom sheet on phones and a centred
 * card from 640px, moving like the app's other dialogs (a fade only with
 * reduced motion). For Base UI's Dialog backdrop and popup.
 */

export const SHEET_BACKDROP =
  "fixed inset-0 isolate z-50 bg-ink/40 transition-opacity duration-200 ease-out-strong data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:opacity-0";

export const SHEET_POPUP =
  "fixed inset-x-0 bottom-0 z-50 flex flex-col gap-5 rounded-t-stage bg-snow px-5 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-ink shadow-float outline-hidden transition-[opacity,translate,scale] duration-200 ease-out-strong data-ending-style:translate-y-4 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:translate-y-4 data-starting-style:opacity-0 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-card sm:p-6 sm:data-ending-style:translate-y-[-50%] sm:data-ending-style:scale-[0.97] sm:data-starting-style:translate-y-[-50%] sm:data-starting-style:scale-[0.97] reduce-motion:data-ending-style:translate-y-0 reduce-motion:data-starting-style:translate-y-0 sm:reduce-motion:data-ending-style:translate-y-[-50%] sm:reduce-motion:data-ending-style:scale-100 sm:reduce-motion:data-starting-style:translate-y-[-50%] sm:reduce-motion:data-starting-style:scale-100";
