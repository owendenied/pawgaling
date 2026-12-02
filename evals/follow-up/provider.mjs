// A promptfoo provider for follow-up comparisons (follow-up.v1). It sends
// exactly what the app sends: the prompt, schema and medication filter
// are loaded from src/lib through Vite, which resolves the @/ alias.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { runnerImport } from "vite";

const ROOT = path.resolve(import.meta.dirname, "../..");
// Synthetic test clips stay out of the repo, next to the project.
const CLIPS =
  process.env.PAWGALING_EVAL_CLIPS ??
  path.resolve(ROOT, "../pawgaling-evals/clips");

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
  load("src/lib/ai/prompts/follow-up.v1.ts"),
  load("src/lib/ai/schemas/follow-up.ts"),
  load("src/lib/safety/medication-filter.ts"),
]).then(([prompt, schema, filter]) => ({ prompt, schema, filter }));

export default class FollowUpProvider {
  constructor(options = {}) {
    // Scores are always reported for the first model in AI_MODELS_FOLLOWUP.
    // PAWGALING_EVAL_MODEL tries another model for comparison only; it's
    // not in .env.local, so the env file can't overwrite it.
    this.model =
      options.config?.model ??
      process.env.PAWGALING_EVAL_MODEL ??
      (process.env.AI_MODELS_FOLLOWUP ?? "").split(",")[0].trim();
    if (!this.model) throw new Error("Set AI_MODELS_FOLLOWUP in .env.local");
  }

  id() {
    return `follow-up:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema, filter } = await app;
    const vars = context.vars;
    try {
      const media = [];
      if (vars.firstClip) {
        media.push({
          when: "first",
          kind: "video",
          type: "video/mp4",
          bytes: new Uint8Array(
            await readFile(path.join(CLIPS, vars.firstClip)),
          ),
        });
      }
      if (vars.todayClip) {
        media.push({
          when: "today",
          kind: "video",
          type: "video/mp4",
          bytes: new Uint8Array(
            await readFile(path.join(CLIPS, vars.todayClip)),
          ),
        });
      }

      const answer = await generateText({
        model: google(this.model),
        ...prompt.followUpPrompt(
          {
            pet: vars.pet,
            plan: vars.plan,
            start: vars.start,
            earlier: vars.checkIn.earlier ?? [],
            answers: vars.checkIn.answers,
            watchFor: vars.checkIn.watchFor,
            notes: vars.checkIn.notes ?? null,
            media,
          },
          new Date(vars.today),
        ),
        output: Output.object({ schema: schema.followUpOutputSchema }),
        maxRetries: 1,
        providerOptions: (await settings).providerOptionsFor(this.model),
        timeout: 60_000,
      });
      const output = answer.output;
      const lines = [
        output.summary,
        ...output.observations,
        ...output.watchFor,
        ...output.redFlags,
      ];
      return {
        output,
        metadata: {
          model: this.model,
          promptVersion: prompt.FOLLOW_UP_PROMPT_VERSION,
          raw: answer.text,
          // What the app's medication filter would remove.
          unsafe: lines.filter(filter.hasUnsafeWording),
        },
      };
    } catch (error) {
      return { error: `${error.name}: ${error.message}` };
    }
  }
}
