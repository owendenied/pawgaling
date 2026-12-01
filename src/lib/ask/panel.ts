import "server-only";

import type { AskItem } from "@/components/ask/ask-panel";
import { requireViewer } from "@/lib/auth/viewer";
import { getPetQuestions } from "@/lib/data/questions";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { suggestedQuestions } from "@/lib/mock/questions";
import type { Pet } from "@/lib/types/pet";

import type { AskPlace } from "./context";
import { emergencyHref } from "./emergency";

/**
 * What "Ask about {name}" starts with on a check's result or a recovery
 * plan: the conversation there so far, and questions to tap. The demo
 * suggests its recorded questions; owners get two to start with.
 *
 * @param pet - The pet the screen is about.
 * @param place - The check or plan the screen shows.
 * @returns The panel's conversation, suggestions and whether it saves.
 * @throws Error when the database can't be read.
 */
export async function askPanelProps(
  pet: Pet,
  place: AskPlace,
): Promise<{
  initial: AskItem[];
  suggestions: string[];
  saving: boolean;
}> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return {
      initial: [],
      suggestions: suggestedQuestions(pet.id).map((item) => item.question),
      saving: false,
    };
  }
  const [questions, rules] = await Promise.all([
    getPetQuestions(pet.id, place),
    getRedFlagRules(),
  ]);
  return {
    initial: questions.map((question) => ({
      question,
      emergencyHref: emergencyHref(question.answer, pet.id, rules, question.id),
    })),
    // Only before the first question: after that the conversation leads.
    suggestions:
      questions.length > 0
        ? []
        : "checkId" in place
          ? [
              "What should I tell the vet?",
              `When is ${pet.name}'s next vaccine due?`,
            ]
          : [`Is ${pet.name} getting better?`, "What should I tell the vet?"],
    saving: true,
  };
}
