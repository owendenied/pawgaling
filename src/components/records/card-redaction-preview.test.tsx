import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";
import type { RedactionBox } from "@/lib/media/redact-card";

import { CardRedactionPreview } from "./card-redaction-preview";

const SAMPLE_BOXES: RedactionBox[] = [
  {
    id: "pii-0",
    x: 40,
    y: 30,
    width: 240,
    height: 36,
    kind: "name",
    label: "Owner name",
    enabled: true,
  },
  {
    id: "pii-1",
    x: 40,
    y: 90,
    width: 200,
    height: 32,
    kind: "phone",
    label: "Phone number",
    enabled: true,
  },
];

describe("CardRedactionPreview", () => {
  it("renders suggested blackout boxes with accessible toggle controls", () => {
    const onToggleBox = vi.fn();
    const onSetAllBoxes = vi.fn();
    const onToggleHeaderCover = vi.fn();

    render(
      <ScreenMood mood="results">
        <CardRedactionPreview
          photoUrl="blob:sample-card"
          petName="Bantay"
          imageWidth={800}
          imageHeight={600}
          checking={false}
          status="detected"
          boxes={SAMPLE_BOXES}
          onToggleBox={onToggleBox}
          onSetAllBoxes={onSetAllBoxes}
          onToggleHeaderCover={onToggleHeaderCover}
          hasHeaderCover={false}
        />
      </ScreenMood>,
    );

    expect(
      screen.getByRole("img", { name: "Photo of Bantay's card" }),
    ).toBeTruthy();
    expect(
      screen.getByText(/2 details will be blacked out on your phone/i),
    ).toBeTruthy();

    const ownerChip = screen.getByRole("button", {
      name: "Owner name · Hidden",
    });
    expect(ownerChip.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(ownerChip);
    expect(onToggleBox).toHaveBeenCalledWith("pii-0");

    const turnAllOff = screen.getByRole("button", { name: "Turn all off" });
    fireEvent.click(turnAllOff);
    expect(onSetAllBoxes).toHaveBeenCalledWith(false);
  });

  it("lets the owner toggle boxes off and still offers a calm header cover when OCR is unavailable", () => {
    const onToggleHeaderCover = vi.fn();

    render(
      <ScreenMood mood="results">
        <CardRedactionPreview
          photoUrl="blob:sample-card"
          petName="Mingming"
          imageWidth={800}
          imageHeight={600}
          checking={false}
          status="unavailable"
          boxes={[]}
          onToggleBox={vi.fn()}
          onSetAllBoxes={vi.fn()}
          onToggleHeaderCover={onToggleHeaderCover}
          hasHeaderCover={false}
        />
      </ScreenMood>,
    );

    expect(
      screen.getByText(/Automatic check isn't available on this device/i),
    ).toBeTruthy();

    const coverBtn = screen.getByRole("button", { name: "Cover top of card" });
    expect(coverBtn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(coverBtn);
    expect(onToggleHeaderCover).toHaveBeenCalledTimes(1);
  });
});
