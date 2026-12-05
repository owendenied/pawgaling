import { useEffect, useRef, useState } from "react";

/**
 * Records one short voice message with the microphone, in whatever audio
 * type the browser makes (WebM in Chrome, MP4 in Safari; both are upload
 * types). It stops on its own at `maxMs`, and the microphone is released
 * as soon as it stops or the component unmounts.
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
  const stopTimer = useRef<number | null>(null);
  const unmounted = useRef(false);
  const [recording, setRecording] = useState(false);
  const [micProblem, setMicProblem] = useState(false);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      if (stopTimer.current !== null) window.clearTimeout(stopTimer.current);
      const active = recorder.current;
      if (active && active.state === "recording") active.stop();
      active?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function start() {
    setMicProblem(false);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        if (stopTimer.current !== null) {
          window.clearTimeout(stopTimer.current);
          stopTimer.current = null;
        }
        stream?.getTracks().forEach((track) => track.stop());
        if (unmounted.current) return;
        setRecording(false);
        onRecorded(new Blob(chunks, { type: next.mimeType }));
      };
      next.start();
      recorder.current = next;
      setRecording(true);
      stopTimer.current = window.setTimeout(() => {
        if (next.state === "recording") next.stop();
      }, maxMs);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (!unmounted.current) setMicProblem(true);
    }
  }

  return {
    recording,
    micProblem,
    start,
    stop: () => {
      if (recorder.current?.state === "recording") recorder.current.stop();
    },
  };
}
