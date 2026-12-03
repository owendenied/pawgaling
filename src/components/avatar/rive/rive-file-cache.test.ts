import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const files = vi.hoisted(
  () =>
    [] as {
      buffer: ArrayBuffer;
      handlers: Map<string, () => void>;
      getInstance: ReturnType<typeof vi.fn>;
    }[],
);

vi.mock("@rive-app/react-webgl2", () => ({
  EventType: { Load: "load", LoadError: "loaderror" },
  RuntimeLoader: { setWasmUrl: vi.fn() },
  RiveFile: class {
    handlers = new Map<string, () => void>();
    getInstance = vi.fn();
    buffer: ArrayBuffer;
    constructor({ buffer }: { buffer: ArrayBuffer }) {
      this.buffer = buffer;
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

import { clearRiveFiles, loadRiveFile, warmRiveFiles } from "./rive-file-cache";
import { clearStills, sceneVersion } from "./still-store";

const fetchMock = vi.fn();

function respond(etag: string | null, ok = true) {
  fetchMock.mockResolvedValueOnce({
    ok,
    headers: new Headers(etag ? { etag } : {}),
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)),
  });
}

// Lets the fetch and its body resolve, so the file is being parsed.
const fetched = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("loadRiveFile", () => {
  beforeEach(() => {
    files.length = 0;
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    localStorage.clear();
    clearRiveFiles();
    clearStills();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses each scene once and shares it", async () => {
    respond('"a1"');
    const first = loadRiveFile("/rive/dog.riv");
    const second = loadRiveFile("/rive/dog.riv");
    await fetched();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(files).toHaveLength(1);
    files[0].handlers.get("load")!();

    await expect(first).resolves.toBe(files[0]);
    await expect(second).resolves.toBe(files[0]);
  });

  it("keeps a reference of its own, so the file outlives its first pet", async () => {
    respond('"a1"');
    const loading = loadRiveFile("/rive/dog.riv");
    await fetched();
    files[0].handlers.get("load")!();
    await loading;
    expect(files[0].getInstance).toHaveBeenCalledTimes(1);
  });

  it("loads the dog and the cat separately", async () => {
    respond('"d"');
    respond('"c"');
    void loadRiveFile("/rive/dog.riv");
    void loadRiveFile("/rive/cat.riv");
    await fetched();
    expect(fetchMock.mock.calls.map(([src]) => src)).toEqual([
      "/rive/dog.riv",
      "/rive/cat.riv",
    ]);
    expect(files).toHaveLength(2);
  });

  it("remembers the scene's version, so old stills aren't shown as new", async () => {
    expect(sceneVersion("/rive/dog.riv")).toBe("0");
    respond('"v2"');
    void loadRiveFile("/rive/dog.riv");
    await fetched();
    expect(sceneVersion("/rive/dog.riv")).toBe('"v2"');
    expect(localStorage.getItem("pawgaling-rive-version:/rive/dog.riv")).toBe(
      '"v2"',
    );
  });

  it("forgets a failed load so a later pet can try again", async () => {
    respond('"a1"');
    const failed = loadRiveFile("/rive/dog.riv");
    await fetched();
    files[0].handlers.get("loaderror")!();
    await expect(failed).rejects.toThrow("/rive/dog.riv");

    respond(null, false);
    await expect(loadRiveFile("/rive/dog.riv")).rejects.toThrow(
      "/rive/dog.riv",
    );
    respond('"a1"');
    void loadRiveFile("/rive/dog.riv");
    await fetched();
    expect(files).toHaveLength(2);
  });

  it("warms each scene once, quietly", async () => {
    respond(null, false);
    warmRiveFiles(["/rive/dog.riv", "/rive/dog.riv"]);
    await fetched();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("downloads ahead but parses only when a pet needs the scene", async () => {
    respond('"a1"');
    warmRiveFiles(["/rive/dog.riv"]);
    await fetched();
    expect(files).toHaveLength(0);

    void loadRiveFile("/rive/dog.riv");
    await fetched();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(files).toHaveLength(1);
  });

  it("fetches again after a failed download ahead", async () => {
    respond(null, false);
    warmRiveFiles(["/rive/dog.riv"]);
    await fetched();
    respond('"a1"');
    void loadRiveFile("/rive/dog.riv");
    await fetched();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(files).toHaveLength(1);
  });
});
