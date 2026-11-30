import { beforeEach, describe, expect, it, vi } from "vitest";

const files = vi.hoisted(
  () =>
    [] as {
      src: string;
      handlers: Map<string, () => void>;
      getInstance: ReturnType<typeof vi.fn>;
    }[],
);

vi.mock("@rive-app/react-webgl2", () => ({
  EventType: { Load: "load", LoadError: "loaderror" },
  RiveFile: class {
    handlers = new Map<string, () => void>();
    getInstance = vi.fn();
    src: string;
    constructor({ src }: { src: string }) {
      this.src = src;
      files.push(this);
    }
    on(type: string, callback: () => void) {
      this.handlers.set(type, callback);
    }
    init() {
      return Promise.resolve();
    }
  },
}));

import { clearRiveFiles, loadRiveFile } from "./rive-file-cache";

describe("loadRiveFile", () => {
  beforeEach(() => {
    files.length = 0;
    clearRiveFiles();
  });

  it("parses each scene once and shares it", async () => {
    const first = loadRiveFile("/rive/dog.riv");
    const second = loadRiveFile("/rive/dog.riv");
    expect(files).toHaveLength(1);
    files[0].handlers.get("load")!();

    await expect(first).resolves.toBe(files[0]);
    await expect(second).resolves.toBe(files[0]);
  });

  it("keeps a reference of its own, so the file outlives its first pet", async () => {
    const loading = loadRiveFile("/rive/dog.riv");
    files[0].handlers.get("load")!();
    await loading;
    expect(files[0].getInstance).toHaveBeenCalledTimes(1);
  });

  it("loads the dog and the cat separately", () => {
    void loadRiveFile("/rive/dog.riv");
    void loadRiveFile("/rive/cat.riv");
    expect(files.map((file) => file.src)).toEqual([
      "/rive/dog.riv",
      "/rive/cat.riv",
    ]);
  });

  it("forgets a failed load so a later pet can try again", async () => {
    const failed = loadRiveFile("/rive/dog.riv");
    files[0].handlers.get("loaderror")!();
    await expect(failed).rejects.toThrow("/rive/dog.riv");

    void loadRiveFile("/rive/dog.riv");
    expect(files).toHaveLength(2);
  });
});
