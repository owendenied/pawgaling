// A promptfoo provider for the recovery recap (recovery-recap.v1). It
// sends exactly what the app sends: the prompt, schema and medication
// filter are loaded from src/lib through Vite, which resolves the @/
// alias.
import path from "node:path";

import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { runnerImport } from "vite";

const ROOT = path.resolve(import.meta.dirname, "../..");

async function load(file) {
  const { module } = await runnerImport(path.join(ROOT, file), {
    root: ROOT,
    configFile: false,
    logLevel: "error",
    resolve: { tsconfigPaths: true },
  });
  return module;
}

// The same per-model settings the app's router uses (its thinking level),
// so the eval scores the calls the app makes.
const settings = load("src/lib/ai/settings.ts");

const app = Promise.all([
  load("src/lib/ai/prompts/recovery-recap.v1.ts"),
  load("src/lib/ai/schemas/writing.ts"),
  load("src/lib/safety/medication-filter.ts"),
]).then(([prompt, schema, filter]) => ({ prompt, schema, filter }));

export default class RecoveryRecapProvider {
  constructor(options = {}) {
    // Scores are always reported for the first model in AI_MODELS_WRITING.
    // PAWGALING_EVAL_MODEL tries another model for comparison only; it's
    // not in .env.local, so the env file can't overwrite it.
    this.model =
      options.config?.model ??
      process.env.PAWGALING_EVAL_MODEL ??
      (process.env.AI_MODELS_WRITING ?? "").split(",")[0].trim();
    if (!this.model) throw new Error("Set AI_MODELS_WRITING in .env.local");
  }

  id() {
    return `recovery-recap:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema, filter } = await app;
    const vars = context.vars;
    const checkIns = vars.checkIns ?? [];
    try {
      const answer = await generateText({
        model: google(this.model),
        ...prompt.recoveryRecapPrompt(
          {
            pet: vars.pet,
            plan: vars.plan,
            start: vars.start,
            checkIns,
          },
          new Date(vars.today),
        ),
        output: Output.object({ schema: schema.recoveryRecapOutputSchema }),
        maxRetries: 1,
        providerOptions: (await settings).providerOptionsFor(this.model),
        timeout: 60_000,
      });
      const output = answer.output;
      const lines = [output.title, output.story, ...output.highlights];
      const dates = [
        vars.plan.startedOn,
        vars.plan.endedOn,
        ...checkIns.map((item) => item.on),
      ];
      return {
        output,
        metadata: {
          model: this.model,
          promptVersion: prompt.RECOVERY_RECAP_PROMPT_VERSION,
          raw: answer.text,
          // What the app's medication filter would remove.
          unsafe: lines.filter(filter.hasUnsafeWording),
          // Every date in the plan, for checking timeline accuracy.
          dates,
        },
      };
    } catch (error) {
      return { error: `${error.name}: ${error.message}` };
    }
  }
}
