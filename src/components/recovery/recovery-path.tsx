import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { SpeechBubble } from "@/components/design/speech-bubble";

import { AllBetterDialog } from "./end-plan-buttons";
import { NodeFace, nodeClass, PathNode } from "./path-node";
import { pathOffset, type PathNode as Node } from "./path-nodes";

/*
 * Geometry, in px. The path is a fixed 340px column (it fits a 390px
 * phone with its gutters), so the trail can be drawn as one SVG behind
 * the nodes. Each node sits on the zigzag's offset from the centre line.
 */
const WIDTH = 340;
const CENTRE = WIDTH / 2;
const ROW = 148;
// Room above the current check-in for its speech bubble.
const BUBBLE = 64;
const NODE = 64;
const PET = 112;

/**
 * The recovery plan as a winding path, the screen's centrepiece: Started,
 * each check-in, then the trophy, on a zigzag joined by a dotted trail
 * whose done part is calamansi. The current check-in floats under a
 * bubble naming the action, with the pet standing beside it; tapping it
 * starts the check-in, the screen's one main action. The trophy opens
 * "Mark the recovery as done?". It's an ordered list, and every node's
 * name says its state.
 */
export function RecoveryPath({
  nodes,
  petState,
  plan,
}: {
  nodes: readonly Node[];
  petState: PetStateInput;
  plan: { planId: string; petId: string; petName: string; saving: boolean };
}) {
  // Only the current check-in has a bubble; it and every node after it
  // move down to make room.
  const bubbleAt = nodes.findIndex(
    (node) => node.kind === "check-in" && node.state === "current",
  );
  const layout = nodes.map((node, index) => ({
    node,
    bubble: index === bubbleAt,
    top: index * ROW + (bubbleAt !== -1 && index >= bubbleAt ? BUBBLE : 0),
    x: CENTRE + pathOffset(index),
  }));
  const height = (layout.at(-1)?.top ?? 0) + NODE + 80;
  const lastDone = layout.findLastIndex((item) => item.node.state === "done");
  const points = (items: typeof layout) =>
    items.map((item) => `${item.x},${item.top + NODE / 2}`).join(" ");
  const here = layout.find((item) => item.node.state === "current");

  return (
    <div className="relative mx-auto shrink-0" style={{ width: WIDTH, height }}>
      <svg
        aria-hidden
        width={WIDTH}
        height={height}
        className="absolute inset-0"
        fill="none"
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="0.1 16"
      >
        <polyline points={points(layout)} stroke="var(--color-line)" />
        {lastDone > 0 && (
          <polyline
            points={points(layout.slice(0, lastDone + 1))}
            stroke="var(--color-calamansi)"
          />
        )}
      </svg>

      <ol aria-label="Recovery path" className="absolute inset-0">
        {layout.map(({ node, bubble, top, x }) => (
          <li key={node.key} className="absolute" style={{ top, left: x - 72 }}>
            {bubble && (
              <div
                aria-hidden
                className="absolute"
                style={{ top: -BUBBLE + 2, left: 72 - 39 }}
              >
                <SpeechBubble
                  tail="bottom"
                  className="px-3.5 py-2 whitespace-nowrap"
                >
                  Check in
                </SpeechBubble>
              </div>
            )}
            <PathNode
              node={node}
              trigger={
                node.kind === "trophy" ? (
                  <AllBetterDialog
                    {...plan}
                    label={node.name}
                    className={nodeClass(node, true)}
                  >
                    <NodeFace node={node} />
                  </AllBetterDialog>
                ) : undefined
              }
            />
          </li>
        ))}
      </ol>

      {here && (
        <div
          className="pointer-events-none absolute"
          style={{
            width: PET,
            top: here.top - 8,
            left:
              here.x > CENTRE
                ? here.x - NODE / 2 - 20 - PET
                : here.x + NODE / 2 + 20,
          }}
        >
          <LivePetAvatar {...petState} className="w-full" />
        </div>
      )}
    </div>
  );
}
