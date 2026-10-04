import type { KeyboardEvent } from "react";

import { BODY_REGION_LABELS, type BodyRegion } from "@/lib/types/body-regions";

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
}

function rect(x: number, y: number, width: number, height: number): string {
  return `M${x} ${y} h${width} v${height} h${-width} Z`;
}

/**
 * Hit areas, in drawing order: later shapes sit on top, so the small parts
 * of the head come last and win over the head itself.
 */
function regionShapes(floppyEars: boolean): [BodyRegion, string][] {
  return [
    ["back", ellipse(140, 110, 44, 14)],
    ["belly", ellipse(134, 152, 34, 11)],
    ["chest", ellipse(98, 136, 14, 18)],
    ["front_right_leg", rect(102, 140, 16, 46)],
    ["back_right_leg", rect(166, 140, 16, 46)],
    ["front_left_leg", rect(80, 142, 22, 46)],
    ["back_left_leg", rect(144, 142, 22, 46)],
    ["tail", ellipse(198, 90, 20, 28)],
    ["head", ellipse(72, 86, 44, 44)],
    [
      "ears",
      floppyEars
        ? `${ellipse(34, 86, 13, 27)} ${ellipse(110, 86, 13, 27)}`
        : `${ellipse(50, 38, 16, 20)} ${ellipse(94, 38, 16, 20)}`,
    ],
    ["eyes", ellipse(72, 80, 28, 11)],
    ["mouth", ellipse(72, 109, 18, 9)],
  ];
}

/**
 * Turns every body region into a button, for tap-to-point. Each one can be
 * focused with Tab and pressed with Enter or Space.
 */
export function TapRegions({
  floppyEars,
  onRegionTap,
}: {
  floppyEars: boolean;
  onRegionTap: (region: BodyRegion) => void;
}) {
  function onKeyDown(event: KeyboardEvent, region: BodyRegion) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRegionTap(region);
    }
  }

  return (
    <g>
      {regionShapes(floppyEars).map(([region, d]) => (
        <path
          key={region}
          d={d}
          role="button"
          tabIndex={0}
          aria-label={BODY_REGION_LABELS[region]}
          data-region={region}
          className="cursor-pointer fill-transparent stroke-transparent outline-none hover:fill-ube/15 focus-visible:fill-ube/15 focus-visible:stroke-ube"
          strokeWidth="3"
          onClick={() => onRegionTap(region)}
          onKeyDown={(event) => onKeyDown(event, region)}
        />
      ))}
    </g>
  );
}
