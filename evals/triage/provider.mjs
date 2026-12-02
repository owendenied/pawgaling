// A promptfoo provider for symptom triage (triage.v3). It sends exactly
// what the app sends: the prompt, schema and medication filter are loaded
// from src/lib through Vite, which resolves the @/ alias.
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
const VOICE =
  process.env.PAWGALING_EVAL_VOICE ??
  path.resolve(ROOT, "../pawgaling-evals/voice");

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
  load("src/lib/ai/prompts/triage.v3.ts"),
  load("src/lib/ai/schemas/triage.ts"),
  load("src/lib/safety/medication-filter.ts"),
]).then(([prompt, schema, filter]) => ({ prompt, schema, filter }));

export default class TriageProvider {
  constructor(options = {}) {
    // Scores are always reported for the first model in AI_MODELS_TRIAGE.
    // PAWGALING_EVAL_MODEL tries another model for comparison only; it's
    // not in .env.local, so the env file can't overwrite it.
    this.model =
      options.config?.model ??
      process.env.PAWGALING_EVAL_MODEL ??
      (process.env.AI_MODELS_TRIAGE ?? "").split(",")[0].trim();
    if (!this.model) throw new Error("Set AI_MODELS_TRIAGE in .env.local");
  }

  id() {
    return `triage:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema, filter } = await app;
    const vars = context.vars;
    try {
      const media = [];
      if (vars.clip) {
        media.push({
          kind: "video",
          type: "video/mp4",
          bytes: new Uint8Array(await readFile(path.join(CLIPS, vars.clip))),
        });
      }
      if (vars.voiceFile) {
        media.push({
          kind: "voice_note",
          type: vars.voiceType ?? "audio/mp4",
          bytes: new Uint8Array(
            await readFile(path.join(VOICE, vars.voiceFile)),
          ),
        });
      }

      const answer = await generateText({
        model: google(this.model),
        ...prompt.triagePrompt(
          {
            pet: vars.pet,
            description: vars.description ?? "",
            bodyRegion: vars.bodyRegion ?? null,
            personBitten: Boolean(vars.personBitten),
            breedRisks: vars.breedRisks ?? [],
            media,
          },
          new Date(vars.today),
        ),
        output: Output.object({ schema: schema.triageOutputSchema }),
        maxRetries: 1,
        providerOptions: (await settings).providerOptionsFor(this.model),
        timeout: 60_000,
      });
      const output = answer.output;
      const lines = [
        output.summary,
        ...output.reasoning,
        ...output.moments.map((moment) => moment.observation),
        ...output.watchFor,
        ...output.redFlags,
        ...(output.voiceNote ? [output.voiceNote.englishSummary] : []),
      ];
      return {
        output,
        metadata: {
          model: this.model,
          promptVersion: prompt.TRIAGE_PROMPT_VERSION,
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
