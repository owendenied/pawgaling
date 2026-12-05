"use client";

import { Check, ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { hexToHsl, hslToHex, isHex, luminance } from "@/lib/color/hsl";
import { cn } from "@/lib/utils";

export interface Swatch {
  hex: string;
  name: string;
}

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// The sliders: a chunky white thumb with an ube ring on a rounded track
// that shows the colours it runs through.
const RANGE = cn(
  "h-3 w-full cursor-pointer appearance-none rounded-full",
  "[&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-ube [&::-webkit-slider-thumb]:bg-white",
  "[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-ube [&::-moz-range-thumb]:bg-white",
  FOCUS,
);

/**
 * A colour picker in the app's own style, for the avatar editor: a
 * swatch button that opens a panel in place (not a pop-up) with natural
 * colours to pick and two sliders to fine-tune the shade and the colour.
 * Every swatch has a plain name for screen readers; the sliders work
 * with the keyboard.
 */
export function ColorPicker({
  label,
  value,
  swatches,
  onChange,
  disabled = false,
  open: controlledOpen,
  onOpenChange,
  emptyLabel,
}: {
  label: string;
  value: string;
  swatches: readonly Swatch[];
  onChange: (hex: string) => void;
  disabled?: boolean;
  /** Optional controlled open state so a group can keep one picker open at a time. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown on the button instead of "Custom" when the underlying trait is auto/unset. */
  emptyLabel?: string;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const panel = useId();
  const hex = isHex(value) ? value.toUpperCase() : swatches[0].hex;
  const named = swatches.find((swatch) => swatch.hex === hex);
  const hsl = hexToHsl(hex);
  const hue = Math.round(hsl.h);
  const shade = Math.round(hsl.l * 100);
  // A grey has no colour to turn, so turning it gives it a little.
  const saturation = hsl.s < 0.08 ? 0.35 : hsl.s;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex min-h-11 items-center gap-2 self-start rounded-xl border-2 border-input bg-card py-1 pr-3 pl-1.5 font-extrabold text-ink disabled:cursor-not-allowed disabled:opacity-50",
          FOCUS,
        )}
      >
        <span
          aria-hidden
          className="size-8 rounded-lg border-2 border-line"
          style={{ background: hex }}
        />
        <span className="sr-only">{label}: </span>
        {emptyLabel ?? named?.name ?? "Custom"}
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 text-muted transition-transform duration-150 reduce-motion:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      {open && !disabled && (
        <div
          id={panel}
          className="flex flex-col gap-4 rounded-2xl border-2 border-line bg-card p-3"
        >
          <div
            role="group"
            aria-label={`${label} colors`}
            className="flex flex-wrap gap-2"
          >
            {swatches.map((swatch) => {
              const picked = !emptyLabel && swatch.hex === hex;
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.name}
                  aria-label={swatch.name}
                  aria-pressed={picked}
                  onClick={() => onChange(swatch.hex)}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full border-2 border-line transition-transform duration-100 hover:scale-105",
                    picked &&
                      "outline-3 outline-offset-2 outline-ube outline-solid",
                    FOCUS,
                  )}
                  style={{ background: swatch.hex }}
                >
                  {picked && (
                    <Check
                      aria-hidden
                      strokeWidth={3}
                      className={cn(
                        "size-4",
                        luminance(swatch.hex) > 0.4 ? "text-ink" : "text-white",
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-extrabold">
            Shade
            <input
              type="range"
              min={8}
              max={95}
              value={shade}
              onChange={(event) =>
                onChange(
                  hslToHex({ ...hsl, l: Number(event.target.value) / 100 }),
                )
              }
              className={RANGE}
              style={{
                background: `linear-gradient(to right, ${hslToHex({ ...hsl, l: 0.08 })}, ${hslToHex({ ...hsl, l: 0.5 })}, ${hslToHex({ ...hsl, l: 0.95 })})`,
              }}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-extrabold">
            Color
            <input
              type="range"
              min={0}
              max={359}
              value={hue}
              onChange={(event) =>
                onChange(
                  hslToHex({
                    h: Number(event.target.value),
                    s: saturation,
                    l: hsl.l,
                  }),
                )
              }
              className={RANGE}
              style={{
                background: `linear-gradient(to right, ${[
                  0, 60, 120, 180, 240, 300, 359,
                ]
                  .map((h) => hslToHex({ h, s: saturation, l: 0.55 }))
                  .join(", ")})`,
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}
