/*
 * Kept apart from prepare-video.ts so screens can show these without
 * loading the video library, which is only fetched once a video is picked.
 */

/** Longest clip we keep. Gemini reads about one frame per second. */
export const MAX_CLIP_SECONDS = 15;
/** Phone videos can be large; the file is read in pieces, never all at once. */
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
