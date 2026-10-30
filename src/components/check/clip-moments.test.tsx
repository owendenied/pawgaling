import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { ClipMoments } from "./clip-moments";

const URL = "https://storage.example/clip.mp4?token=abc";

it("shows a still for each moment and plays the clip from it", () => {
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockResolvedValue(undefined);
  const { container } = render(
    <ClipMoments
      url={URL}
      moments={[
        { time: "0:04", observation: "Lifts the back left paw" },
        { time: "0:20", observation: "Lies down" },
      ]}
      durationSeconds={12}
      name="Kape"
    />,
  );

  const player = screen.getByLabelText<HTMLVideoElement>("Your video of Kape");
  const stills = [...container.querySelectorAll("li video")];
  // A moment past the end of the 12 s clip shows its last frame.
  expect(stills.map((still) => still.getAttribute("src"))).toEqual([
    `${URL}#t=4`,
    `${URL}#t=11.9`,
  ]);

  fireEvent.click(
    screen.getByRole("button", {
      name: "Play from 0:04: Lifts the back left paw",
    }),
  );
  expect(player.currentTime).toBe(4);
  expect(play).toHaveBeenCalled();
});
