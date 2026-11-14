import type { Quest } from "@/lib/home/today";
import { cn } from "@/lib/utils";

import { QuestRow } from "./quest-row";

/**
 * Today's quests: the doses due today and the check-in. Hidden on a day
 * with nothing due, so Home never shows an empty to-do list. A bordered
 * card on desktop; on phones it sits plainly in the sheet.
 */
export function TodayCard({
  quests,
  className,
}: {
  quests: readonly Quest[];
  className?: string;
}) {
  if (quests.length === 0) return null;
  return (
    <section
      aria-labelledby="home-today"
      className={cn(
        "md:rounded-card md:border-2 md:border-line md:bg-snow md:px-4 md:pt-4 md:pb-2",
        className,
      )}
    >
      <h2 id="home-today" className="mb-1 type-eyebrow text-muted md:px-2">
        Today
      </h2>
      <ul className="-mx-2 flex flex-col md:mx-0">
        {quests.map((quest) => (
          <li key={quest.id}>
            <QuestRow quest={quest} />
          </li>
        ))}
      </ul>
    </section>
  );
}
