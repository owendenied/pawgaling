/**
 * How long a prepared clip is, read by the browser. Some recordings (e.g.
 * Chrome's voice notes) don't say, so this may be null.
 *
 * @param file - A video or audio file.
 * @returns The length in seconds, rounded to hundredths, or null.
 */
export function mediaDuration(file: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const element = document.createElement(
      file.type.startsWith("audio/") ? "audio" : "video",
    );
    const url = URL.createObjectURL(file);
    const done = (seconds: number | null) => {
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    element.preload = "metadata";
    element.onloadedmetadata = () =>
      done(
        Number.isFinite(element.duration) && element.duration > 0
          ? Math.round(element.duration * 100) / 100
          : null,
      );
    element.onerror = () => done(null);
    element.src = url;
  });
}
