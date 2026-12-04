"use client";

import { Feather, Languages, Turtle, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useOptimistic, useTransition, type ReactNode } from "react";

import { useLambing } from "@/components/lambing/look-context";
import { ROW, Tile } from "@/components/lambing/rows";
import { IconTile, type Tone } from "@/components/ui/row";
import { SwitchTrack } from "@/components/ui/switch";
import { useLanguage } from "@/lib/copy/language-provider";
import type { Language } from "@/lib/copy/touches";
import { updatePreferences, usePreferences } from "@/lib/design/preferences";
import { cn } from "@/lib/utils";

/**
 * One on/off setting as a settings row: an icon tile, a label, what it
 * does, and the sliding switch. The whole row is the label of a native
 * `role="switch"` checkbox, so tapping anywhere on it toggles, and Space
 * and screen readers work as usual. A disabled row stays readable (its
 * caption says why); only the switch goes flat.
 */
export function SwitchRow({
  icon,
  tone = "cloud",
  label,
  description,
  checked,
  onChange,
  disabled = false,
  busy = false,
}: {
  icon?: ReactNode;
  tone?: Tone;
  label: string;
  description: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** True while the switch's real state is still being found out. */
  busy?: boolean;
}) {
  // The switch is named by its label and described by its line, so a
  // screen reader says "Reduce motion, switch, off", then what it does.
  const id = useId();
  const lambing = useLambing() !== null;
  const control = (
    <>
      <input
        type="checkbox"
        role="switch"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        aria-busy={busy || undefined}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        className="peer sr-only"
      />
      <SwitchTrack className={icon ? undefined : "mt-0.5"} />
    </>
  );
  // The new look: the panel's row language, and a tile only where the
  // row names a channel (the preferences go without).
  if (lambing)
    return (
      <label
        className={cn(
          ROW,
          "cursor-pointer hover:bg-paper/60 has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent",
          !icon && "items-start",
        )}
      >
        {icon && <Tile tone="paper">{icon}</Tile>}
        <span className="min-w-0 flex-1">
          <span
            id={`${id}-label`}
            className="block text-[16px] leading-[1.3] font-extrabold text-ink"
          >
            {label}
          </span>
          <span
            id={`${id}-description`}
            className="mt-px block text-[13.5px] leading-[1.4] font-bold text-paper-muted"
          >
            {description}
          </span>
        </span>
        {control}
      </label>
    );
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-3.5 px-4 py-3 hover:bg-cloud has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent">
      {icon && <IconTile tone={tone}>{icon}</IconTile>}
      <span className="min-w-0 flex-1">
        <span
          id={`${id}-label`}
          className="block text-[17px] leading-snug font-bold text-ink"
        >
          {label}
        </span>
        <span
          id={`${id}-description`}
          className="mt-0.5 block type-caption text-muted"
        >
          {description}
        </span>
      </span>
      {control}
    </label>
  );
}

/**
 * Filipino touches: on by default, the product's own voice. Off shows
 * the same greetings and cheers in plain English. The setting is saved
 * in this browser and mirrored to a cookie; the route then refreshes so
 * text rendered on the server follows, and the switch holds its new
 * place while that happens. Safety disclaimers are always shown in both
 * languages, whatever this says.
 */
function LanguageSwitch() {
  const language = useLanguage();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(language);
  const lambing = useLambing() !== null;

  function change(on: boolean) {
    const next: Language = on ? "taglish" : "english";
    startTransition(() => {
      setShown(next);
      updatePreferences({ language: next });
      router.refresh();
    });
  }

  return (
    <SwitchRow
      icon={lambing ? undefined : <Languages />}
      label="Filipino touches"
      description="Greetings and cheers like Magandang umaga and Galing! Off shows plain English."
      checked={shown === "taglish"}
      onChange={change}
    />
  );
}

/**
 * The sound, reduced-motion, simple-pet and language settings, saved in
 * this browser for now.
 */
export function PreferenceSwitches() {
  const { soundOn, reduceMotion, simplePet } = usePreferences();
  // The new look's preferences are plain rows, without icons.
  const lambing = useLambing() !== null;
  return (
    <>
      <SwitchRow
        icon={lambing ? undefined : <Volume2 />}
        label="Sound effects"
        description="Small sounds for taps and celebrations. Never on results or emergencies."
        checked={soundOn}
        onChange={(on) => updatePreferences({ soundOn: on })}
      />
      <SwitchRow
        icon={lambing ? undefined : <Turtle />}
        label="Reduce motion"
        description="Turns animations down. Your phone's own setting is always followed too."
        checked={reduceMotion}
        onChange={(on) => updatePreferences({ reduceMotion: on })}
      />
      <SwitchRow
        icon={lambing ? undefined : <Feather />}
        label="Simple pet"
        description="A simpler drawn pet and rooms. Lighter for older phones and on data."
        checked={simplePet}
        onChange={(on) => updatePreferences({ simplePet: on })}
      />
      <LanguageSwitch />
    </>
  );
}
