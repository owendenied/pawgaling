import "server-only";

import { cron } from "inngest";

import { createAdminClient } from "@/lib/supabase/admin";

import { inngest } from "../client";

/**
 * Supabase Free pauses a project after about 7 days without activity, and
 * the defense can't wait for it to wake. One small query a day keeps it
 * awake.
 */
export const keepDatabaseAwake = inngest.createFunction(
  { id: "keep-database-awake", triggers: [cron("TZ=Asia/Manila 0 6 * * *")] },
  async ({ step }) => {
    const pets = await step.run("count-pets", async () => {
      const { count, error } = await createAdminClient()
        .from("pets")
        .select("id", { count: "exact", head: true });
      if (error) throw new Error(`Database didn't answer: ${error.message}`);
      return count ?? 0;
    });
    return { pets };
  },
);
