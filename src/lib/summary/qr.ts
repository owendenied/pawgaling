import "server-only";

import qrcode from "qrcode-generator";

/** Blank modules around the code; scanners need at least four. */
const QUIET_ZONE = 4;

export interface QrCode {
  /** Width and height in modules, quiet zone included. */
  size: number;
  /** One SVG path that draws every dark module, in module units. */
  path: string;
}

/**
 * Draws a QR code as SVG path data, so a page can show it as plain SVG
 * and the library stays on the server. Error correction is level M (about
 * 15% of the code can be damaged), enough for a phone screen held up to a
 * vet's camera.
 *
 * @param text - What the code holds: a vet summary's share link.
 * @returns The code's size in modules and the path of its dark modules.
 */
export function qrCode(text: string): QrCode {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const parts: string[] = [];
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) {
        parts.push(`M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`);
      }
    }
  }
  return { size: count + QUIET_ZONE * 2, path: parts.join("") };
}
