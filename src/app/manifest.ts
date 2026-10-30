import type { MetadataRoute } from "next";

/**
 * The web app manifest, so Pawgaling can be added to a Home Screen. On
 * iPhone that's what lets it receive push notifications. Kept minimal for
 * the PWA work to build on; the app icons come with the artwork. Colors
 * are the cream and ube tokens from globals.css, written out because the
 * manifest can't read CSS.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pawgaling",
    short_name: "Pawgaling",
    description: "For the days between vet visits.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#FFF7EC",
    theme_color: "#7B5CD6",
    lang: "en",
  };
}
