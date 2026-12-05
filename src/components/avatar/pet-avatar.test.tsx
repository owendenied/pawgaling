import { readFileSync } from "node:fs";

import { fireEvent, render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ScreenMood } from "@/components/design/screen-mood";
import {
  avatarPresetNames,
  defaultAvatarTraits,
  getAvatarPreset,
} from "@/lib/pets/avatar-presets";
import { BODY_REGIONS, bodyRegionNumber } from "@/lib/types/body-regions";
import {
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
  type AvatarTraits,
} from "@/lib/types/pet";

import { SEATED_CONTOURS } from "./artwork/seated-contours";
import { PetAvatar } from "./pet-avatar";
import { TraitEditor } from "./trait-editor";
import { AVATAR_MOODS, type PetAvatarProps } from "./types";

const props: PetAvatarProps = {
  "aria-label": "Bantay, looking happy",
  species: "dog",
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: 1,
  ears: 1,
  tail: 1,
  build: 1,
  health: 100,
  energy: 90,
  mood: 0,
  bandage: 0,
  examined: false,
};

// Animations aren't under test, so skip them.
function renderStill(ui: ReactNode) {
  return render(<MotionConfig skipAnimations>{ui}</MotionConfig>);
}

describe("PetAvatar", () => {
  it("is an image with a readable label", () => {
    renderStill(<PetAvatar {...props} />);
    expect(
      screen.getByRole("img", { name: "Bantay, looking happy" }),
    ).toBeDefined();
  });

  it("draws a cat and unknown trait variants without breaking", () => {
    renderStill(
      <PetAvatar
        {...props}
        species="cat"
        pattern={99}
        ears={99}
        tail={99}
        build={4}
        mood={12}
      />,
    );
    expect(screen.getByRole("img")).toBeDefined();
  });

  it("puts the bandage on the requested region", () => {
    const { container } = renderStill(
      <PetAvatar {...props} bandage={bodyRegionNumber("back_left_leg")} />,
    );
    expect(
      container.querySelector("[data-bandage]")?.getAttribute("data-bandage"),
    ).toBe("back_left_leg");
  });

  it.each([
    [AVATAR_FIGURES.side, "front_left_leg"],
    [AVATAR_FIGURES.seated, "front_right_leg"],
  ] as const)(
    "keeps a healing dressing on the waving paw in figure %d",
    (figure, region) => {
      const { container } = renderStill(
        <PetAvatar
          {...props}
          figure={figure}
          bandage={bodyRegionNumber(region)}
          healing={0.5}
        />,
      );
      const dressing = container.querySelector(`[data-bandage="${region}"]`)!;
      expect(dressing.getAttribute("transform")).toContain("scale(0.6)");
      expect(
        dressing.closest('[style*="transform-origin"]')?.getAttribute("style"),
      ).toContain(
        figure === AVATAR_FIGURES.side ? "92px 142px" : "447px 1163px",
      );
    },
  );

  it.each([AVATAR_FIGURES.side, AVATAR_FIGURES.seated])(
    "keeps the Turkish Van's coloured tail and clear torso in figure %d",
    (figure) => {
      const traits = getAvatarPreset("cat", "Turkish Van")!;
      const { container } = renderStill(
        <PetAvatar {...props} {...traits} species="cat" figure={figure} />,
      );
      const tail = container.querySelector("[data-tail] path")!;
      expect([
        tail.getAttribute("fill"),
        tail.getAttribute("stroke"),
      ]).toContain(traits.coatSecondary.toLowerCase());
      const overlays = container.querySelectorAll(
        `[data-pattern="${AVATAR_PATTERNS.saddle}"]`,
      );
      expect(overlays[0].childElementCount).toBe(0);
      expect(overlays[1].childElementCount).toBeGreaterThan(0);
    },
  );

  it("shows the scanning ring only while examined", () => {
    const { container, rerender } = renderStill(<PetAvatar {...props} />);
    expect(container.querySelector("[data-examined]")).toBeNull();
    rerender(
      <MotionConfig skipAnimations>
        <PetAvatar {...props} examined />
      </MotionConfig>,
    );
    expect(container.querySelector("[data-examined]")).not.toBeNull();
  });

  it.each([AVATAR_FIGURES.side, AVATAR_FIGURES.seated])(
    "reports taps on every body region in figure %d",
    (figure) => {
      const onRegionTap = vi.fn();
      const { container } = renderStill(
        <PetAvatar {...props} figure={figure} onRegionTap={onRegionTap} />,
      );
      for (const region of BODY_REGIONS) {
        fireEvent.click(container.querySelector(`[data-region="${region}"]`)!);
        expect(onRegionTap).toHaveBeenLastCalledWith(region);
      }
    },
  );

  it("leaves the accessible region list to the screen", () => {
    renderStill(<PetAvatar {...props} onRegionTap={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("steps aside on emergency screens", () => {
    renderStill(
      <ScreenMood mood="emergency">
        <PetAvatar {...props} />
      </ScreenMood>,
    );
    expect(screen.queryByRole("img")).toBeNull();
  });

  it.each(Object.values(AVATAR_MOODS))(
    "renders an unusual mix with independent eyes and accessories in mood %d",
    (mood) => {
      const { container } = renderStill(
        <ScreenMood mood="results">
          <PetAvatar
            {...props}
            species="cat"
            figure={AVATAR_FIGURES.stocky}
            pattern={AVATAR_PATTERNS.custom}
            ears={AVATAR_EARS.cat.earTipped}
            tail={AVATAR_TAILS.cat.kinked}
            coatType={AVATAR_COAT_TYPES.curly}
            muzzle={AVATAR_MUZZLES.long}
            eyeColorLeft="#65ABC1"
            eyeColorRight="#B98436"
            coatTertiary="#856ACB"
            markings={["eyebrows", "blaze", "socks", "muzzleMask"]}
            customSkin={{ bandana: true, charm: "star", recoveryCone: true }}
            mood={mood}
            bandage={bodyRegionNumber("tail")}
            selectedRegion="mouth"
            onRegionTap={vi.fn()}
          />
        </ScreenMood>,
      );
      for (const selector of [
        '[data-ears="earTipped"]',
        '[data-tail="kinked"] [data-bandage="tail"]',
        '[data-coat="curly"]',
        '[data-muzzle="long"]',
        '[data-pattern="11"]',
        '[data-iris="#65ABC1"]',
        '[data-iris="#B98436"]',
        '[fill="#856ACB"]',
        '[data-marking="blaze"]',
        '[data-marking="eyebrows"]',
        '[data-marking="socks"]',
        '[data-marking="muzzleMask"]',
        '[data-accessory="bandana"]',
        '[data-accessory="recovery-cone"]',
        '[data-charm="star"]',
        '[data-region="mouth"][data-selected="true"]',
      ]) {
        expect(container.querySelector(selector), selector).not.toBeNull();
      }
    },
  );

  it("renders a pointed breed preset with the matching head and tail", () => {
    const preset = getAvatarPreset("cat", "Himalayan")!;
    const { container } = renderStill(
      <PetAvatar {...props} {...preset} species="cat" />,
    );
    expect(container.querySelector('[data-muzzle="snub"]')).not.toBeNull();
    expect(
      container.querySelector('[data-tail="plume"] path')?.getAttribute("fill"),
    ).toBe(preset.coatSecondary);
    expect(container.querySelector('[data-pattern="6"] path')).not.toBeNull();
  });

  it.each([
    ["dog", "Aspin"],
    ["cat", "Puspin"],
  ] as const)(
    "uses the approved %s contours in the %s preset",
    (species, breed) => {
      const name = breed.toLowerCase();
      const artwork = new DOMParser().parseFromString(
        readFileSync(`src/components/avatar/artwork/${name}-rest.svg`, "utf8"),
        "image/svg+xml",
      );
      const drawing = SEATED_CONTOURS[species];
      const { container } = renderStill(
        <PetAvatar
          {...props}
          {...getAvatarPreset(species, breed)!}
          species={species}
        />,
      );
      const portrait = container.querySelector(`[data-character="${name}"]`)!;
      const rendered = [...portrait.querySelectorAll("path")].map((path) =>
        path.getAttribute("d"),
      );
      for (const [layer, expected] of [
        [`${name}-face-silhouette`, drawing.head],
        ["full-body-under-head", drawing.body],
        ["left-paw-silhouette", drawing.paws[0][0]],
        [
          species === "cat"
            ? "hooked-tail-silhouette"
            : "curled-tail-silhouette",
          drawing.tail[0],
        ],
      ]) {
        expect(artwork.getElementById(layer)?.getAttribute("d")).toBe(expected);
        expect(rendered).toContain(expected);
      }
      expect(
        portrait.querySelector("[data-accessory], [data-charm]"),
      ).toBeNull();
    },
  );

  it.each(["dog", "cat"] as const)(
    "renders the complete %s preset catalog with independent SVG clip IDs",
    (species) => {
      const breeds = avatarPresetNames(species);
      const { container } = renderStill(
        <>
          {breeds.map((breed) => (
            <PetAvatar
              key={breed}
              {...props}
              {...getAvatarPreset(species, breed)!}
              species={species}
              aria-label={breed}
            />
          ))}
        </>,
      );
      expect(container.querySelectorAll("[data-figure]")).toHaveLength(
        breeds.length,
      );
      const clips = [...container.querySelectorAll("clipPath")].map(
        (clip) => clip.id,
      );
      expect(new Set(clips).size).toBe(clips.length);
    },
  );

  it("can apply a breed preset and mix individual traits without resetting it", () => {
    const onChange = vi.fn();
    function Editor() {
      const [traits, setTraits] = useState<AvatarTraits>(
        defaultAvatarTraits("dog"),
      );
      return (
        <TraitEditor
          species="dog"
          traits={traits}
          onChange={(next) => {
            setTraits(next);
            onChange(next);
          }}
        />
      );
    }
    render(<Editor />);
    // The look is in tabs: the preset is under Coat, ears under Shape and
    // accessories under Extras.
    fireEvent.click(screen.getByRole("tab", { name: "Coat" }));
    fireEvent.change(screen.getByLabelText("Breed preset"), {
      target: { value: "Poodle" },
    });
    fireEvent.click(screen.getByRole("tab", { name: "Shape" }));
    fireEvent.click(screen.getByRole("radio", { name: "Ear-tipped" }));
    fireEvent.click(screen.getByRole("tab", { name: "Extras" }));
    fireEvent.click(screen.getByLabelText("Bandana"));
    fireEvent.click(screen.getByLabelText("Recovery cone"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        ears: AVATAR_EARS.dog.earTipped,
        coatType: AVATAR_COAT_TYPES.curly,
        customSkin: { bandana: true, charm: "none", recoveryCone: true },
      }),
    );
  });

  it("shows cat-exclusive trait labels and charms in TraitEditor without changing dog labels", () => {
    const onCatChange = vi.fn();
    render(
      <TraitEditor
        species="cat"
        traits={defaultAvatarTraits("cat")}
        onChange={onCatChange}
      />,
    );
    expect(
      screen.getByRole("radio", { name: "Classic pointed" }),
    ).toBeDefined();
    expect(screen.getByRole("radio", { name: "Curled-back" })).toBeDefined();
    expect(
      screen.getByRole("radio", { name: "Wide / Oriental" }),
    ).toBeDefined();
    expect(
      screen.getByRole("radio", { name: "Fluffy feathered" }),
    ).toBeDefined();
    expect(
      screen.getByRole("radio", { name: "Question-mark upright" }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "Coat" }));
    expect(screen.getByRole("radio", { name: "Mackerel tabby" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Tortoiseshell" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Turkish Van" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Plush / dense" })).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "Face" }));
    expect(screen.getByRole("radio", { name: "Flat / Persian" })).toBeDefined();
    expect(
      screen.getByRole("radio", { name: "Cheek ruff / mane" }),
    ).toBeDefined();
    expect(screen.getByLabelText("Forehead M / brow pips")).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "Extras" }));
    fireEvent.click(screen.getByRole("radio", { name: "Bell" }));
    expect(onCatChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        customSkin: expect.objectContaining({ charm: "bell" }),
      }),
    );
    expect(screen.getByRole("radio", { name: "Fish tag" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Bow tie" })).toBeDefined();
  });

  it("updates both eyes together by default, supports odd-eyed mode, and shows bandana color when bandana is on", () => {
    const onChange = vi.fn();
    function Editor() {
      const [traits, setTraits] = useState<AvatarTraits>(
        defaultAvatarTraits("cat"),
      );
      return (
        <TraitEditor
          species="cat"
          traits={traits}
          onChange={(next) => {
            setTraits(next);
            onChange(next);
          }}
        />
      );
    }
    render(<Editor />);

    // Unified eye color updates both eyes at once.
    fireEvent.click(screen.getByRole("tab", { name: "Face" }));
    fireEvent.click(screen.getByRole("button", { name: /Eye color/ }));
    fireEvent.click(screen.getByRole("button", { name: "Emerald" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        eyeColorLeft: "#3FA34D",
        eyeColorRight: "#3FA34D",
      }),
    );

    // Odd-eyed toggle unlocks independent Left eye and Right eye pickers.
    fireEvent.click(screen.getByLabelText("Different eye colors (odd-eyed)"));
    fireEvent.click(screen.getByRole("button", { name: /Right eye/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ice blue" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        eyeColorLeft: "#3FA34D",
        eyeColorRight: "#8FD3F4",
      }),
    );

    // Turning off odd-eyed mode syncs both eyes back to the left eye color.
    fireEvent.click(screen.getByLabelText("Different eye colors (odd-eyed)"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        eyeColorLeft: "#3FA34D",
        eyeColorRight: "#3FA34D",
      }),
    );

    // Bandana unlocks Bandana color and survives breed preset changes.
    fireEvent.click(screen.getByRole("tab", { name: "Extras" }));
    expect(screen.queryByRole("button", { name: /Bandana color/ })).toBeNull();
    fireEvent.click(screen.getByLabelText("Bandana"));
    fireEvent.click(screen.getByRole("button", { name: /Bandana color/ }));
    fireEvent.click(screen.getByRole("button", { name: "Mango" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        coatTertiary: "#FFC21A",
        customSkin: expect.objectContaining({ bandana: true }),
      }),
    );

    // Picking a breed preset keeps the owner's bandana on.
    fireEvent.change(screen.getByLabelText("Breed preset"), {
      target: { value: "Siamese" },
    });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        customSkin: expect.objectContaining({ bandana: true }),
      }),
    );
  });

  it.each(["bell", "fish", "bow"] as const)(
    "renders cat-exclusive SVG charm %s in side and seated figures",
    (charm) => {
      for (const figure of [AVATAR_FIGURES.side, AVATAR_FIGURES.seated]) {
        const { container } = renderStill(
          <PetAvatar
            {...props}
            species="cat"
            figure={figure}
            customSkin={{ bandana: false, recoveryCone: false, charm }}
          />,
        );
        expect(
          container.querySelector(`[data-charm="${charm}"]`),
          `${charm} on figure ${figure}`,
        ).not.toBeNull();
      }
    },
  );
});

describe("the Rive pet", () => {
  it.each([
    ["dog", "Bantay, looking happy"],
    ["cat", "Mingming, looking happy"],
  ] as const)(
    "falls back to the drawn %s when the scene can't run",
    async (species, label) => {
      // The test browser has no WebGL2, so the Rive scene throws as it
      // starts: the drawn pet stays and the rest of the screen is unaffected.
      render(
        <div>
          <PetAvatar {...props} species={species} aria-label={label} stage />
          <p>After the pet</p>
        </div>,
      );
      await new Promise((resolve) => setTimeout(resolve, 300));
      const avatar = screen.getByRole("img", { name: label });
      expect(avatar.dataset.renderer).toBe("svg");
      expect(avatar.querySelector("svg")).not.toBeNull();
      expect(screen.getByText("After the pet")).toBeDefined();
    },
  );

  it("switches cleanly between dog and cat on the stage", async () => {
    const { rerender } = render(
      <PetAvatar {...props} species="dog" aria-label="Bantay" stage />,
    );
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(screen.getByRole("img", { name: "Bantay" }).dataset.renderer).toBe(
      "svg",
    );

    rerender(
      <PetAvatar {...props} species="cat" aria-label="Mingming" stage />,
    );
    await new Promise((resolve) => setTimeout(resolve, 150));
    const catAvatar = screen.getByRole("img", { name: "Mingming" });
    expect(catAvatar.dataset.renderer).toBe("svg");
    expect(catAvatar.querySelector("svg")).not.toBeNull();
  });
});
