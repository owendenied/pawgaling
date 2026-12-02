import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";
import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { BODY_REGIONS } from "@/lib/types/body-regions";

import { ExamBody3D } from "./exam-body-3d";
import {
  collectPastRegions,
  DRACO_DECODER_PATH,
  EXAM_MODEL_CONFIG,
  isBodyRegion,
  isTapGesture,
  regionHighlightStyle,
  resolveRegionFromObjectName,
  shouldUseExamBody3D,
} from "./exam-body-3d-helpers";

describe("exam-body-3d helpers", () => {
  it("resolves all 12 canonical body regions and glTF suffixes", () => {
    for (const region of BODY_REGIONS) {
      expect(isBodyRegion(region)).toBe(true);
      expect(resolveRegionFromObjectName(region)).toBe(region);
      expect(resolveRegionFromObjectName(`${region}.001`)).toBe(region);
      expect(resolveRegionFromObjectName(`${region}_2`)).toBe(region);
    }
    expect(resolveRegionFromObjectName("Camera")).toBeNull();
    expect(resolveRegionFromObjectName("ground_shadow")).toBeNull();
  });

  it("collects unique past regions in canonical order", () => {
    const regions = collectPastRegions(
      [
        { bodyRegion: "back_left_leg" },
        { bodyRegion: null },
        { bodyRegion: "ears" },
      ],
      [{ bodyRegion: "back_left_leg" }, { bodyRegion: "tail" }],
    );
    expect(regions).toEqual(["ears", "back_left_leg", "tail"]);
  });

  it("disables 3D in emergency mode, reduced motion, simple pet, no WebGL, or 2D mode", () => {
    const base = {
      mood: "results" as const,
      reduceMotion: false,
      simplePet: false,
      webglSupported: true,
      viewMode: "3d" as const,
    };
    expect(shouldUseExamBody3D(base)).toBe(true);
    expect(shouldUseExamBody3D({ ...base, mood: "emergency" })).toBe(false);
    expect(shouldUseExamBody3D({ ...base, reduceMotion: true })).toBe(false);
    expect(shouldUseExamBody3D({ ...base, simplePet: true })).toBe(false);
    expect(shouldUseExamBody3D({ ...base, webglSupported: false })).toBe(false);
    expect(shouldUseExamBody3D({ ...base, viewMode: "2d" })).toBe(false);
  });

  it("prioritizes selected > hovered > past > idle highlights using brand colors", () => {
    expect(
      regionHighlightStyle("back_left_leg", {
        selected: "back_left_leg",
        hovered: "back_left_leg",
        pastRegions: ["back_left_leg"],
      }),
    ).toMatchObject({ kind: "selected", emissive: BRAND_COLORS.ube });

    expect(
      regionHighlightStyle("back_left_leg", {
        selected: "ears",
        hovered: "back_left_leg",
        pastRegions: ["back_left_leg"],
      }),
    ).toMatchObject({ kind: "hovered", emissive: BRAND_COLORS.ube });

    expect(
      regionHighlightStyle("back_left_leg", {
        selected: "ears",
        hovered: null,
        pastRegions: ["back_left_leg"],
      }),
    ).toMatchObject({ kind: "past", emissive: BRAND_COLORS.mango });

    expect(
      regionHighlightStyle("tail", {
        selected: "ears",
        hovered: null,
        pastRegions: ["back_left_leg"],
      }),
    ).toMatchObject({ kind: "idle", emissiveIntensity: 0 });
  });

  it("distinguishes taps from orbit drags", () => {
    expect(isTapGesture({ x: 100, y: 100 }, { x: 103, y: 104 })).toBe(true);
    expect(isTapGesture({ x: 100, y: 100 }, { x: 112, y: 100 })).toBe(false);
  });

  it("uses self-hosted GLBs and Draco decoders with CC-BY credits", () => {
    expect(DRACO_DECODER_PATH).toBe("/draco/");
    expect(EXAM_MODEL_CONFIG.dog.url).toBe("/3d/exam-dog.glb");
    expect(EXAM_MODEL_CONFIG.cat.url).toBe("/3d/exam-cat.glb");
    expect(EXAM_MODEL_CONFIG.dog.creditAuthor).toBe("Flightyfelon");
    expect(EXAM_MODEL_CONFIG.cat.creditAuthor).toBe("Omabuarts Studio");
  });
});

describe("ExamBody3D component", () => {
  it("falls back cleanly to the 2D picker when WebGL is unavailable (jsdom)", () => {
    render(
      <ScreenMood mood="results">
        <ExamBody3D
          species="dog"
          petName="Bantay"
          selectedRegion={null}
          pastRegions={["back_left_leg"]}
          onRegionTap={vi.fn()}
          fallback={<div data-testid="fallback-2d">2D picker</div>}
        />
      </ScreenMood>,
    );

    expect(screen.getByTestId("fallback-2d")).toBeTruthy();
    expect(screen.getByText("Tap Bantay, or pick below")).toBeTruthy();
  });

  it("never renders in emergency mode", () => {
    const { container } = render(
      <ScreenMood mood="emergency">
        <ExamBody3D
          species="dog"
          petName="Bantay"
          selectedRegion={null}
          onRegionTap={vi.fn()}
          fallback={<div data-testid="fallback-2d">2D picker</div>}
        />
      </ScreenMood>,
    );

    expect(container.querySelector("[data-exam-renderer]")).toBeNull();
    expect(screen.queryByTestId("fallback-2d")).toBeNull();
  });
});
