// A promptfoo provider for the written vet summary. It sends exactly what
// the app sends: the prompt, schema and safety filter's wording check are
// loaded from src/lib through Vite, which resolves the @/ alias.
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
  load("src/lib/ai/prompts/vet-summary.v1.ts"),
  load("src/lib/ai/schemas/writing.ts"),
  load("src/lib/safety/medication-filter.ts"),
  load("src/lib/types/summary.ts"),
]).then(([prompt, schema, filter, types]) => ({
  prompt,
  schema,
  filter,
  types,
}));

export default class VetSummaryProvider {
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
    return `vet-summary:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema, filter, types } = await app;
    const summary = types.vetSummarySchema.parse(context.vars.summary);
    try {
      const answer = await generateText({
        model: google(this.model),
        ...prompt.vetSummaryPrompt(summary),
        output: Output.object({ schema: schema.vetSummaryOutputSchema }),
        maxRetries: 1,
        providerOptions: (await settings).providerOptionsFor(this.model),
        timeout: 60_000,
      });
      const output = answer.output;
      const lines = [
        output.overview,
        ...output.timeline.map((line) => line.event),
        ...output.questionsForVet,
      ];
      return {
        output,
        metadata: {
          model: this.model,
          promptVersion: prompt.VET_SUMMARY_PROMPT_VERSION,
          raw: answer.text,
          // What the app's medication filter would remove.
          unsafe: lines.filter(filter.hasUnsafeWording),
          // Every date the records give, for checking the timeline.
          dates: [
            ...JSON.stringify(prompt.vetSummaryFacts(summary)).matchAll(
              /\d{4}-\d{2}-\d{2}/g,
            ),
          ].map((match) => match[0]),
        },
      };
    } catch (error) {
      return { error: `${error.name}: ${error.message}` };
    }
  }
}
