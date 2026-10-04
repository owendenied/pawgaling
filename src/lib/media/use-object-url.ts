import { useEffect, useMemo } from "react";

/**
 * A temporary URL for previewing a photo, clip or voice note, freed when
 * the blob changes or the component goes away.
 *
 * @param blob - What to preview, or null.
 * @returns A blob: URL, or null.
 */
export function useObjectUrl(blob: Blob | null): string | null {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
