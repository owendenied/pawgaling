"use client";

import { RIVE_DOG } from "./pet-view-model";
import RivePet, { type RivePetProps } from "./rive-pet";

/** Backwards-compatible wrapper rendering the Rive dog scene by default. */
export default function RiveDog(props: RivePetProps) {
  return <RivePet config={RIVE_DOG} {...props} />;
}
