"use client";

import { useEffect } from "react";

import { queueMoment, type PetMoment } from "./pet-moments";

/**
 * Queues a moment for the pet to play the next time a room shows it, for
 * a server page that knows one has been earned. Renders nothing.
 */
export function QueueMoment({
  petId,
  moment,
}: {
  petId: string;
  moment: PetMoment;
}) {
  useEffect(() => {
    queueMoment(petId, moment);
  }, [petId, moment]);
  return null;
}
