"use client";

import { useEffect } from "react";

import { usePreferences } from "@/lib/design/preferences";
import type { Species } from "@/lib/types/common";

import { rivePetConfig } from "./rive/pet-view-model";
import { riveSupported } from "./rive/rive-support";

/** Waits at most this long for an idle moment before loading anyway. */
const IDLE_TIMEOUT_MS = 4000;

/**
 * Downloads the owner's pets' Rive scenes while the browser is idle, from
 * any page, so a pet that appears later (Home's stage, a new still) finds
 * its scene here instead of waiting for an 8–12 MB download. Parsing waits
 * until a pet needs the scene. Skipped with "Simple pet" on, without
 * WebGL2, and when the browser asks to save data. Renders nothing.
 */
export function WarmPetScenes({ species }: { species: readonly Species[] }) {
  const { simplePet } = usePreferences();
  const wanted = [...new Set(species)].sort().join(",");

  useEffect(() => {
    if (!wanted || simplePet || saveData() || !riveSupported()) return;
    const srcs = wanted
      .split(",")
      .map((name) => rivePetConfig(name as Species).src);
    const warm = () => {
      void import("./rive/rive-file-cache").then(({ warmRiveFiles }) =>
        warmRiveFiles(srcs),
      );
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(warm, { timeout: IDLE_TIMEOUT_MS });
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(warm, 1000);
    return () => clearTimeout(timer);
  }, [wanted, simplePet]);

  return null;
}

function saveData(): boolean {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  return connection?.saveData === true;
}
