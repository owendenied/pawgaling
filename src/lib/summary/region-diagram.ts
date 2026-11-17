import type { BodyRegion } from "@/lib/types/body-regions";

/*
 * A plain diagram of a four-legged pet from the side, facing left, split
 * into the 12 body regions, for the vet summary. It's deliberately
 * neutral (not the cute avatar): it shows a vet where the owner pointed.
 * The same shapes draw on the page (SVG) and in the PDF (react-pdf), so
 * they're plain path data here. Parts are in drawing order, back to front.
 */

export const DIAGRAM_VIEWBOX = { width: 240, height: 140 };

export interface DiagramPart {
  region: BodyRegion;
  d: string;
  /** On the far side of the pet (its right legs), drawn a shade darker. */
  far?: boolean;
}

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
}

function ellipse(cx: number, cy: number, rx: number, ry: number) {
  return `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
}

// The torso is an ellipse centred at (140, 76), 55 wide and 24 tall
// (radii); x = 110 meets its outline at y ≈ 55.9 and 96.1.
export const DIAGRAM_PARTS: readonly DiagramPart[] = [
  { region: "front_right_leg", d: roundRect(96, 86, 12, 42, 5), far: true },
  { region: "back_right_leg", d: roundRect(178, 86, 12, 42, 5), far: true },
  {
    region: "tail",
    d: "M190 66 Q214 58 220 32 Q222 25 228 29 Q228 64 194 78 Z",
  },
  { region: "back", d: "M110 76 L110 55.9 A55 24 0 0 1 195 76 Z" },
  { region: "belly", d: "M110 76 L195 76 A55 24 0 0 1 110 96.1 Z" },
  { region: "chest", d: "M110 55.9 A55 24 0 0 0 110 96.1 Z" },
  { region: "chest", d: "M70 54 L94 58 L104 72 L86 82 Z" },
  { region: "front_left_leg", d: roundRect(84, 88, 14, 42, 6) },
  { region: "back_left_leg", d: roundRect(168, 88, 14, 42, 6) },
  { region: "head", d: ellipse(62, 44, 24, 23) },
  { region: "ears", d: "M54 25 L62 6 L74 23 Z" },
  { region: "mouth", d: ellipse(40, 55, 14, 10) },
  { region: "eyes", d: ellipse(52, 39, 5, 5.5) },
];
