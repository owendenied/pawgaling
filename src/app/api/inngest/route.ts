import { serve } from "inngest/next";

import { inngest } from "@/lib/inngest/client";
import { functions } from "@/lib/inngest/functions";

// Inngest calls this to run each step. Deployed, the SDK checks every
// request's signature with INNGEST_SIGNING_KEY and uses the configured site
// origin instead of trusting an incoming Host header during registration.
const serveOrigin =
  process.env.NODE_ENV === "production"
    ? process.env.NEXT_PUBLIC_SITE_URL?.trim() || undefined
    : undefined;

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions,
  serveOrigin,
});
