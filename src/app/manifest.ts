import type { MetadataRoute } from "next";

import { BRAND_COLORS } from "@/lib/design/brand-colors";

/**
 * The web app manifest, so Pawgaling can be added to a Home Screen. On
 * iPhone that's what lets it receive push notifications. The icons are
 * the w-paw on ube, made by src/app/app-icons. The launch screen and the
 * status bar take the wall color, so the app opens into the room.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pawgaling",
    short_name: "Pawgaling",
    description: "For the days between vet visits.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: BRAND_COLORS.wall,
    theme_color: BRAND_COLORS.wall,
    lang: "en",
    icons: [
      {
        src: "/app-icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/app-icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/app-icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
