"use client";

import { useEffect } from "react";

import { canDraw3d } from "./webgl";
import { MODEL_FILES } from "@/lib/avatar/model-contract";
import { readPreferences } from "@/lib/design/preferences";
import { ROOM_FILES, type Room } from "@/lib/rooms/room-contract";
import type { Species } from "@/lib/types/common";

/** What the browser says about the connection, where it says anything. */
interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Whether background downloads would cost the owner too much: the data
 * saver is on, or the connection is 3G or slower. Each model is about
 * 1 MB, so on a slow link they'd compete with what the screen needs now.
 *
 * @param connection - `navigator.connection`, missing in Safari and
 *   Firefox (those preload as usual).
 * @returns True when nothing should load in the background.
 */
export function holdBackDownloads(connection: Connection | undefined): boolean {
  if (!connection) return false;
  if (connection.saveData) return true;
  return ["slow-2g", "2g", "3g"].includes(connection.effectiveType ?? "");
}

/**
 * The model files to download ahead, in order: the pets' models first,
 * then the rooms. A species is listed once however many pets share it.
 *
 * @param species - The species of the pets the owner will see.
 * @param rooms - The rooms the next screens draw.
 * @returns Model URLs.
 */
export function preloadUrls(
  species: readonly Species[],
  rooms: readonly Room[],
): string[] {
  return [
    ...new Set(species.map((kind) => MODEL_FILES[kind])),
    ...rooms.map((room) => ROOM_FILES[room]),
  ];
}

/**
 * Downloads the 3D pet's code and the given models in the background
 * while the page is idle, one model per idle moment so reading them never
 * holds up a tap, so the next screen's room is ready the moment it opens.
 * It skips browsers that can't draw 3D, slow or data-saving connections
 * (`holdBackDownloads`), and the "Simple pet" setting. Renders nothing.
 *
 * @param species - The species of the owner's pets (only their models
 *   download; another species' model is about 1 MB nobody sees).
 * @param rooms - The rooms to have ready.
 */
export function Preload3d({
  species,
  rooms,
}: {
  species: readonly Species[];
  rooms: readonly Room[];
}) {
  // A new array each render; the list only matters when a value changes.
  const urls = preloadUrls(species, rooms).join(" ");

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: Connection })
      .connection;
    if (
      !urls ||
      holdBackDownloads(connection) ||
      readPreferences().simplePet ||
      !canDraw3d()
    ) {
      return;
    }
    const list = urls.split(" ");
    let cancel = () => {};
    let stopped = false;
    const later = (run: () => void) => {
      if ("requestIdleCallback" in window) {
        // No deadline: it only runs when nothing else needs the page.
        const handle = window.requestIdleCallback(run);
        cancel = () => window.cancelIdleCallback(handle);
      } else {
        const timer = setTimeout(run, 500);
        cancel = () => clearTimeout(timer);
      }
    };
    later(() => {
      import("./three-pet-avatar")
        .then(({ preloadModel }) => {
          const next = (index: number) => {
            if (stopped || index >= list.length) return;
            preloadModel(list[index]);
            later(() => next(index + 1));
          };
          next(0);
        })
        .catch(() => {
          // Each screen loads what it needs anyway.
        });
    });
    return () => {
      stopped = true;
      cancel();
    };
  }, [urls]);
  return null;
}
