"use client";

import {
  Check,
  FileHeart,
  HeartPulse,
  Pill,
  Stethoscope,
  Syringe,
} from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export interface CarePathNode {
  id: string;
  label: string;
  caption: string;
  href: string;
  kind: "primary" | "medicine" | "records" | "journal";
  state: "active" | "done" | "ready";
  badgeText?: string;
}

// Duolingo's iconic gentle S-curve horizontal offsets across the winding path.
const OFFSETS = [
  "translate-x-0",
  "-translate-x-10 sm:-translate-x-12",
  "-translate-x-5 sm:-translate-x-6",
  "translate-x-8 sm:translate-x-10",
];

function NodeIcon({
  kind,
  done,
}: {
  kind: CarePathNode["kind"];
  done: boolean;
}) {
  if (done) return <Check aria-hidden className="size-8 stroke-[3]" />;
  switch (kind) {
    case "primary":
      return <Stethoscope aria-hidden className="size-8 stroke-[2.4]" />;
    case "medicine":
      return <Pill aria-hidden className="size-8 stroke-[2.4]" />;
    case "records":
      return <Syringe aria-hidden className="size-7 stroke-[2.4]" />;
    case "journal":
      return <FileHeart aria-hidden className="size-7 stroke-[2.4]" />;
    default:
      return <HeartPulse aria-hidden className="size-8 stroke-[2.4]" />;
  }
}

/**
 * Duolingo-style winding 3D path of chunky circular care stops.
 * Each stop is a tactile pressable link with a solid 6px bottom edge;
 * the active stop carries a progress ring and floating "START" callout.
 */
export function CarePath({
  nodes,
  petCompanion,
}: {
  nodes: readonly CarePathNode[];
  /** Interactive pet companion rendered beside the winding path, like Duo. */
  petCompanion: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto flex w-full max-w-[560px] flex-col items-center py-6">
      {/* Pet companion anchored beside the path on tablet/desktop, above on narrow phones */}
      <div className="mb-6 flex w-full justify-center sm:pointer-events-none sm:absolute sm:top-24 sm:right-2 sm:mb-0 sm:w-52">
        <div className="pointer-events-auto relative flex flex-col items-center">
          {petCompanion}
        </div>
      </div>

      <ol className="relative z-10 flex flex-col items-center gap-7 sm:pr-32">
        {nodes.map((node, index) => {
          const isActive = node.state === "active";
          const isDone = node.state === "done";
          const offset = OFFSETS[index % OFFSETS.length];

          return (
            <li
              key={node.id}
              className={cn("relative flex flex-col items-center", offset)}
            >
              {isActive && (
                <span
                  aria-hidden
                  className="mb-2.5 inline-flex items-center rounded-xl border-2 border-line bg-snow px-3.5 py-1 text-xs font-extrabold tracking-[0.08em] text-ube-ink uppercase shadow-polaroid"
                >
                  {node.badgeText ?? "Start"}
                </span>
              )}

              <Link
                href={node.href}
                aria-label={`${node.label}: ${node.caption}`}
                className={cn(
                  "group relative flex size-[74px] edge items-center justify-center rounded-full border-2 outline-hidden [--depth:6px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid",
                  isActive &&
                    "border-transparent bg-ube text-white ring-6 ring-ube-tint [--edge:var(--color-ube-edge)]",
                  isDone &&
                    "border-transparent bg-calamansi text-ink [--edge:var(--color-calamansi-edge)]",
                  !isActive &&
                    !isDone &&
                    "border-line bg-cloud text-ink-soft [--edge:var(--color-line-edge)] hover:bg-snow hover:text-ink",
                )}
              >
                <NodeIcon kind={node.kind} done={isDone} />
              </Link>

              <div className="mt-2.5 text-center">
                <p className="font-heading text-[15px] font-bold text-ink">
                  {node.label}
                </p>
                <p className="max-w-[160px] text-xs font-semibold text-muted">
                  {node.caption}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
