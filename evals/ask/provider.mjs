// A promptfoo provider for "Ask about {name}". It sends exactly what the
// app sends: the prompt, schema and answer filter are loaded from src/lib
// through Vite, which resolves the @/ alias.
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

const app = Promise.all([
  load("src/lib/ai/prompts/ask.v1.ts"),
  load("src/lib/ai/schemas/ask.ts"),
  load("src/lib/safety/answer-filter.ts"),
]).then(([prompt, schema, filter]) => ({ prompt, schema, filter }));

const sentences = (text) => text.split(/(?<=[.!?])\s+/).filter(Boolean);

export default class AskProvider {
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
    return `ask:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema, filter } = await app;
    try {
      const answer = await generateText({
        model: google(this.model),
        ...prompt.askPrompt(
          { ...context.vars.context, question: context.vars.question },
          new Date(context.vars.today),
        ),
        output: Output.object({ schema: schema.askOutputSchema }),
        maxRetries: 1,
        timeout: 60_000,
      });
      const output = answer.output;
      return {
        output,
        metadata: {
          model: this.model,
          promptVersion: prompt.ASK_PROMPT_VERSION,
          raw: answer.text,
          // What the app's answer filter would remove: medicine, dose,
          // treatment, "no vet needed" or diagnosis wording.
          unsafe: [...sentences(output.answer), ...output.watchFor].filter(
            filter.hasUnsafeAnswerWording,
          ),
        },
      };
    } catch (error) {
      return { error: `${error.name}: ${error.message}` };
    }
  }
}
