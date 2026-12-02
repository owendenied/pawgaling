// A promptfoo provider for card photo → record lines. It sends exactly
// what the app sends: the prompt and schema are loaded from src/lib/ai
// through Vite, which resolves the @/ alias, rather than copied here.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { runnerImport } from "vite";

const ROOT = path.resolve(import.meta.dirname, "../..");
// Mock or fully blurred cards only, kept out of the repo.
const CARDS =
  process.env.PAWGALING_EVAL_CARDS ??
  path.resolve(ROOT, "../pawgaling-evals/cards");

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
  load("src/lib/ai/prompts/record-scan.v1.ts"),
  load("src/lib/ai/schemas/record-scan.ts"),
]).then(([prompt, schema]) => ({ prompt, schema }));

export default class RecordScanProvider {
  constructor(options = {}) {
    // Scores are always reported for the first model in AI_MODELS_LIGHT.
    this.model =
      options.config?.model ??
      (process.env.AI_MODELS_LIGHT ?? "").split(",")[0].trim();
    if (!this.model) throw new Error("Set AI_MODELS_LIGHT in .env.local");
  }

  id() {
    return `record-scan:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema } = await app;
    const vars = context.vars;
    const card = new Uint8Array(await readFile(path.join(CARDS, vars.card)));
    const pet = {
      species: vars.species,
      breed: vars.breed,
      isMixedBreed: vars.isMixedBreed,
      birthDate: vars.birthDate,
    };
    try {
      const answer = await generateText({
        model: google(this.model),
        ...prompt.recordScanPrompt(pet, card, new Date(vars.today)),
        output: Output.object({ schema: schema.recordScanOutputSchema }),
        maxRetries: 1,
        providerOptions: (await settings).providerOptionsFor(this.model),
        timeout: 60_000,
      });
      return {
        output: answer.output,
        metadata: {
          model: this.model,
          promptVersion: prompt.RECORD_SCAN_PROMPT_VERSION,
          raw: answer.text,
        },
      };
    } catch (error) {
      return { error: `${error.name}: ${error.message}` };
    }
  }
}
