import { ImageResponse } from "next/og";

import { appIconSvg } from "./paw-mark";

/**
 * Renders the app icon as a PNG, for the places that don't take SVG: the
 * iPhone Home Screen and the installed Android app.
 *
 * @param size - Width and height in pixels.
 * @param shape - "rounded" for an icon shown as is; "square" when the
 *   platform cuts its own shape (iOS, Android maskable icons).
 * @returns The PNG response.
 */
export function iconImage(
  size: number,
  shape: "rounded" | "square",
): ImageResponse {
  const src = `data:image/svg+xml;base64,${Buffer.from(appIconSvg(shape)).toString("base64")}`;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      {/* ImageResponse draws plain <img> only; next/image doesn't apply. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} width={size} height={size} alt="" />
    </div>,
    { width: size, height: size },
  );
}
