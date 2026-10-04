"use client";

import { updatePreferences, usePreferences } from "@/lib/design/preferences";

function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span>
        <span className="block font-extrabold">{label}</span>
        <span className="block text-muted-foreground">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      {/* The knob jumps rather than slides, so there's no motion to reduce. */}
      <span
        aria-hidden
        className="relative h-8 w-14 shrink-0 rounded-full border-2 border-input bg-muted peer-checked:border-ube peer-checked:bg-ube peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ube after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white peer-checked:after:translate-x-6"
      />
    </label>
  );
}

/** The sound and reduced-motion settings, saved in this browser for now. */
export function PreferenceSwitches() {
  const { soundOn, reduceMotion } = usePreferences();
  return (
    <div className="divide-y-2">
      <SwitchRow
        label="Sound effects"
        description="Small sounds for taps and celebrations. Never on results or emergencies."
        checked={soundOn}
        onChange={(on) => updatePreferences({ soundOn: on })}
      />
      <SwitchRow
        label="Reduce motion"
        description="Turns animations down. Your phone's own setting is always followed too."
        checked={reduceMotion}
        onChange={(on) => updatePreferences({ reduceMotion: on })}
      />
    </div>
  );
}
