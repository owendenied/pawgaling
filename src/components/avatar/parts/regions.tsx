import type { BodyRegion } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import type { earShape, furShape, muzzleShape, tailShape } from "./anatomy";

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
}

// A leg: a rounded bar, so the picked one is outlined like a leg, not a box.
function leg(x: number, y: number, width: number, height: number): string {
  const r = width / 2;
  return `M${x} ${y + r} a${r} ${r} 0 0 1 ${width} 0 v${height - width} a${r} ${r} 0 0 1 ${-width} 0 Z`;
}

/**
 * Hit areas, in drawing order: later shapes sit on top, so the small parts
 * of the head come last and win over the head itself.
 */
const BODY_REGIONS: [BodyRegion, string][] = [
  ["back", ellipse(139, 124, 47, 24)],
  ["belly", ellipse(134, 152, 34, 11)],
  ["chest", ellipse(98, 136, 14, 18)],
  ["front_right_leg", leg(102, 140, 16, 46)],
  ["back_right_leg", leg(166, 140, 16, 46)],
  ["front_left_leg", leg(80, 142, 22, 46)],
  ["back_left_leg", leg(144, 142, 22, 46)],
];

/**
 * Makes every body region tappable, for tap-to-point. Pointer only: each
 * screen using tap-to-point gives keyboard and screen reader users its own
 * list of regions.
 */
export function TapRegions({
  ears,
  tail,
  muzzle,
  fur,
  headTransform,
  selectedRegion,
  onRegionTap,
}: {
  ears: ReturnType<typeof earShape>;
  tail: ReturnType<typeof tailShape>;
  muzzle: ReturnType<typeof muzzleShape>;
  fur: ReturnType<typeof furShape>;
  headTransform?: string;
  selectedRegion?: BodyRegion | null;
  onRegionTap: (region: BodyRegion) => void;
}) {
  function hit(region: BodyRegion, d: string, mirror = false) {
    const selected = selectedRegion === region;
    return (
      <path
        key={mirror ? `${region}-far` : region}
        d={d}
        transform={mirror ? "translate(144 0) scale(-1 1)" : undefined}
        data-region={region}
        data-selected={selected || undefined}
        className={cn(
          "cursor-pointer",
          region === "tail"
            ? cn(
                tail.filled ? "hover:fill-ube/15" : "fill-none",
                selected
                  ? "stroke-ube/20"
                  : "stroke-transparent hover:stroke-ube/15",
              )
            : selected
              ? "fill-ube/20 stroke-ube"
              : "fill-transparent stroke-transparent hover:fill-ube/15",
        )}
        fill={region === "tail" && tail.filled ? "transparent" : undefined}
        strokeWidth={region === "tail" ? tail.width + 10 : 2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        onClick={() => onRegionTap(region)}
      />
    );
  }

  const head = hit("head", fur.head || ellipse(72, 86, 44, 44));
  const earPaths = [hit("ears", ears.near), hit("ears", ears.far, true)];
  return (
    <g>
      {hit("tail", tail.path)}
      {BODY_REGIONS.map(([region, d]) => hit(region, d))}
      <g transform={headTransform}>
        {ears.front ? [head, ...earPaths] : [...earPaths, head]}
        {hit("eyes", ellipse(72, 80, 28, 11))}
        {hit(
          "mouth",
          ellipse(muzzle.cx, 109 + (muzzle.mouthY ?? 0), muzzle.rx - 3, 10),
        )}
      </g>
    </g>
  );
}
