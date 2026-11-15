import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { coatShade, PetPhoto } from "./pet-photo";

describe("PetPhoto", () => {
  it("shows the dog silhouette when there is no photo", () => {
    const { container } = render(<PetPhoto species="dog" coat="#C68642" />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('[data-silhouette="dog"]')).not.toBeNull();
  });

  it("shows the cat silhouette for a cat", () => {
    const { container } = render(
      <PetPhoto species="cat" coat="#8A8D91" photoUrl={null} />,
    );
    expect(container.querySelector('[data-silhouette="cat"]')).not.toBeNull();
    expect(container.querySelector('[data-silhouette="dog"]')).toBeNull();
  });

  it("shows the photo, with no alt text, when there is a link", () => {
    const { container } = render(
      <PetPhoto
        species="dog"
        coat="#C68642"
        photoUrl="https://example.test/bantay.jpg"
      />,
    );
    const image = container.querySelector("img");
    expect(image?.getAttribute("src")).toBe("https://example.test/bantay.jpg");
    // Decorative: the pet's name beside it carries the meaning.
    expect(image?.getAttribute("alt")).toBe("");
    expect(container.querySelector("[data-silhouette]")).toBeNull();
  });

  it("falls back to the silhouette when the photo fails to load", () => {
    const { container } = render(
      <PetPhoto
        species="cat"
        coat="#8A8D91"
        photoUrl="https://example.test/gone.jpg"
      />,
    );
    const image = container.querySelector("img");
    expect(image).not.toBeNull();
    fireEvent.error(image as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('[data-silhouette="cat"]')).not.toBeNull();
  });

  it("tries again when it gets a new link", () => {
    const { container, rerender } = render(
      <PetPhoto species="dog" coat="#C68642" photoUrl="https://a.test/1.jpg" />,
    );
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();

    rerender(
      <PetPhoto species="dog" coat="#C68642" photoUrl="https://a.test/2.jpg" />,
    );
    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      "https://a.test/2.jpg",
    );
  });

  it("draws the silhouette in the pet's coat", () => {
    const { container } = render(<PetPhoto species="dog" coat="#C68642" />);
    expect(container.querySelector('g[fill="#C68642"]')).not.toBeNull();
  });

  it("never paints a colour it can't read", () => {
    const { container } = render(<PetPhoto species="dog" coat="tan" />);
    expect(container.querySelector('g[fill="tan"]')).toBeNull();
    expect(container.querySelector("[data-silhouette]")).not.toBeNull();
  });
});

describe("coatShade", () => {
  it("darkens a light or mid coat", () => {
    expect(coatShade("#FFFFFF")).toContain("var(--color-ink)");
    expect(coatShade("#C68642")).toContain("var(--color-ink)");
  });

  it("lightens a coat too dark for a shade to show", () => {
    expect(coatShade("#1F1D24")).toContain("var(--color-white)");
  });

  it("falls back to a neutral for anything that isn't a hex colour", () => {
    expect(coatShade("tan")).toBe("var(--color-line-edge)");
  });
});
