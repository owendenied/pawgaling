import { useRef, useState } from "react";

/**
 * Records one short voice message with the microphone, in whatever audio
 * type the browser makes (WebM in Chrome, MP4 in Safari; both are upload
 * types). It stops on its own at `maxMs`, and the microphone is released
 * as soon as it stops.
 *
 * @param maxMs - The longest recording, in milliseconds.
 * @param onRecorded - Gets the recording once it stops.
 * @returns Whether it's recording, whether the microphone failed, and
 *   start and stop.
 */
export function useVoiceRecorder(
  maxMs: number,
  onRecorded: (audio: Blob) => void,
) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const [micProblem, setMicProblem] = useState(false);

  async function start() {
    setMicProblem(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        onRecorded(new Blob(chunks, { type: next.mimeType }));
      };
      next.start();
      recorder.current = next;
      setRecording(true);
      window.setTimeout(() => {
        if (next.state === "recording") next.stop();
      }, maxMs);
    } catch {
      setMicProblem(true);
    }
  }

  return {
    recording,
    micProblem,
    start,
    stop: () => recorder.current?.stop(),
  };
}
