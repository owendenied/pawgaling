import Link from "next/link";
import type { ReactNode } from "react";

import { Trophy } from "@/components/design/reward-art";
import { Tick } from "@/components/ui/option-card";
import { cn } from "@/lib/utils";

import type { PathNode as Node } from "./path-nodes";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid";

// A 64px disc on a 6px edge. Nodes that open something press into it;
// the rest stand on the same edge without moving, so the path reads as
// one row of stepping stones.
const BASE =
  "relative flex size-16 shrink-0 items-center justify-center rounded-full border-2";

const LOOK: Record<Node["state"] | "trophy", string> = {
  done: "border-transparent bg-calamansi text-ink [--edge:var(--color-calamansi-edge)]",
  current:
    "border-transparent bg-ube text-white [--edge:var(--color-ube-edge)]",
  upcoming: "border-line bg-cloud text-muted [--edge:var(--color-line-edge)]",
  // Hollow and dashed, never red: a skipped check-in isn't a failure.
  skipped: "border-[3px] border-dashed border-input bg-snow text-muted",
  trophy:
    "border-mango bg-mango-tint text-mango-ink [--edge:var(--color-mango-edge)]",
};

/** The class of a node's disc, for the trophy's dialog trigger too. */
export function nodeClass(node: Node, pressable: boolean): string {
  const look = node.kind === "trophy" ? "trophy" : node.state;
  return cn(
    BASE,
    LOOK[look],
    look !== "skipped" &&
      (pressable
        ? `edge cursor-pointer depth-3 ${FOCUS}`
        : "shadow-[0_6px_0_var(--edge)]"),
  );
}

/** What's drawn on a node's face. */
export function NodeFace({ node }: { node: Node }) {
  if (node.kind === "trophy") return <Trophy className="size-11" />;
  switch (node.state) {
    case "done":
      return <Tick className="size-8" />;
    case "current":
      return <Star className="size-8" />;
    case "skipped":
      return null;
    case "upcoming":
      return <span aria-hidden className="size-3.5 rounded-full bg-line" />;
  }
}

function Star({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path
        d="m12 3.2 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.5l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * One stop on the recovery path. A node with somewhere to go is a link
 * named for its state ("Day 2 check-in, done, better"); a node that only
 * shows carries the same name as text for screen readers. The visible
 * label and caption under it repeat the name, so they're hidden from
 * screen readers. The current node floats 3px on a 2.4s loop, the only
 * loop on the screen besides the pet; with reduced motion it holds still.
 * `trigger` replaces the link, for the trophy's dialog.
 */
export function PathNode({
  node,
  trigger,
}: {
  node: Node;
  trigger?: ReactNode;
}) {
  const face = <NodeFace node={node} />;
  const disc =
    trigger ??
    (node.href ? (
      <Link
        href={node.href}
        aria-label={node.name}
        className={nodeClass(node, true)}
      >
        {face}
      </Link>
    ) : (
      <span className={nodeClass(node, false)}>
        {face}
        <span className="sr-only">{node.name}</span>
      </span>
    ));

  return (
    <div className="flex w-36 flex-col items-center">
      <div
        className={cn(
          node.state === "current" &&
            "animate-float reduce-motion:animate-none",
        )}
      >
        {disc}
      </div>
      <p
        aria-hidden
        className="relative mt-2.5 rounded-lg bg-snow px-1.5 py-0.5 text-center text-[15px] leading-tight font-extrabold text-ink"
      >
        {node.label}
      </p>
      {node.caption && (
        <p
          aria-hidden
          className={cn(
            "relative rounded-lg bg-snow px-1.5 text-center type-caption",
            node.trend === "better" ? "text-calamansi-ink" : "text-muted",
          )}
        >
          {node.caption}
        </p>
      )}
    </div>
  );
}
