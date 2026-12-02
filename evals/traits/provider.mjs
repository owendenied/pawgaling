// A promptfoo provider for photo → avatar traits. It sends exactly what
// the app sends: the prompt and schema are loaded from src/lib/ai through
// Vite, which resolves the @/ alias, rather than copied here.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { runnerImport } from "vite";

const ROOT = path.resolve(import.meta.dirname, "../..");
// The team's own pet photos stay out of the repo.
const PHOTOS =
  process.env.PAWGALING_EVAL_PHOTOS ??
  path.resolve(ROOT, "../pawgaling-evals/photos");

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
  load("src/lib/ai/prompts/traits.v1.ts"),
  load("src/lib/ai/schemas/traits.ts"),
]).then(([prompt, schema]) => ({ prompt, schema }));

export default class TraitsProvider {
  constructor(options = {}) {
    // Scores are always reported for the first model in AI_MODELS_LIGHT.
    this.model =
      options.config?.model ??
      (process.env.AI_MODELS_LIGHT ?? "").split(",")[0].trim();
    if (!this.model) throw new Error("Set AI_MODELS_LIGHT in .env.local");
  }

  id() {
    return `traits:${this.model}`;
  }

  async callApi(_prompt, context) {
    const { prompt, schema } = await app;
    const vars = context.vars;
    const photo = new Uint8Array(await readFile(path.join(PHOTOS, vars.photo)));
    const pet = {
      species: vars.species,
      breed: vars.breed,
      isMixedBreed: vars.isMixedBreed,
      birthDate: vars.birthDate,
    };
    try {
      const answer = await generateText({
        model: google(this.model),
        ...prompt.traitsPrompt(pet, photo, new Date()),
        output: Output.object({ schema: schema.traitsOutputSchema }),
        maxRetries: 1,
        providerOptions: (await settings).providerOptionsFor(this.model),
        timeout: 60_000,
      });
      return {
        output: answer.output,
        metadata: {
          model: this.model,
          promptVersion: prompt.TRAITS_PROMPT_VERSION,
          raw: answer.text,
        },
      };
    } catch (error) {
      return { error: `${error.name}: ${error.message}` };
    }
  }
}
