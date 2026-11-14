"use client";

import { Turtle, Volume2 } from "lucide-react";
import type { ReactNode } from "react";

import { IconTile, type Tone } from "@/components/ui/row";
import { SwitchTrack } from "@/components/ui/switch";
import { updatePreferences, usePreferences } from "@/lib/design/preferences";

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
}: {
  icon?: ReactNode;
  tone?: Tone;
  label: string;
  description: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-3.5 px-4 py-3 hover:bg-cloud has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent">
      {icon && <IconTile tone={tone}>{icon}</IconTile>}
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-snug font-bold text-ink">
          {label}
        </span>
        <span className="mt-0.5 block text-sm font-semibold text-muted">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        className="peer sr-only"
      />
      <SwitchTrack />
    </label>
  );
}

/** The sound and reduced-motion settings, saved in this browser for now. */
export function PreferenceSwitches() {
  const { soundOn, reduceMotion } = usePreferences();
  return (
    <>
      <SwitchRow
        icon={<Volume2 />}
        tone="mango"
        label="Sound effects"
        description="Small sounds for taps and celebrations. Never on results or emergencies."
        checked={soundOn}
        onChange={(on) => updatePreferences({ soundOn: on })}
      />
      <SwitchRow
        icon={<Turtle />}
        tone="calamansi"
        label="Reduce motion"
        description="Turns animations down. Your phone's own setting is always followed too."
        checked={reduceMotion}
        onChange={(on) => updatePreferences({ reduceMotion: on })}
      />
    </>
  );
}
