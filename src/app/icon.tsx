import { appIconSvg } from "@/lib/design/paw-mark";

// The browser tab icon: the app icon as SVG, sharp at any size.
export const contentType = "image/svg+xml";

export default function Icon() {
  return new Response(appIconSvg("rounded"), {
    headers: { "Content-Type": contentType },
  });
}
