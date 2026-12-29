import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LAYOUT_IDS, getLayout } from "../registry";

const loaderMocks = vi.hoisted(() => ({
  platformOS: "ios" as "ios" | "android" | "web",
  assetOverride: null as { localUri: string | null; uri: string } | null,
  fileReadSpy: vi.fn(),
}));

vi.mock("react-native", () => ({
  Platform: {
    get OS() {
      return loaderMocks.platformOS;
    },
  },
}));

vi.mock("expo-asset", () => ({
  Asset: {
    fromModule: (mod: unknown) => ({
      localUri:
        loaderMocks.assetOverride !== null
          ? loaderMocks.assetOverride.localUri
          : pathToFileURL(String(mod)).href,
      uri:
        loaderMocks.assetOverride !== null
          ? loaderMocks.assetOverride.uri
          : pathToFileURL(String(mod)).href,
      downloadAsync: vi.fn(async () => undefined),
    }),
  },
}));

vi.mock("expo-file-system", () => ({
  File: class {
    constructor(private readonly uri: string) {}
    async arrayBuffer(): Promise<ArrayBuffer> {
      loaderMocks.fileReadSpy(this.uri);
      const filePath = this.uri.startsWith("file://")
        ? fileURLToPath(this.uri)
        : this.uri;
      const buf = readFileSync(filePath);
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
  },
}));

vi.mock("./static/data.rn", async () => {
  const { LAYOUTS } = await import("../registry/layouts");
  const textPacks: Record<string, unknown> = {};
  const layouts: Record<string, () => unknown> = {};
  for (const layout of Object.values(LAYOUTS)) {
    const packId = layout.text.id;
    const dir = resolve("src/data/packs/text", packId);
    textPacks[packId] = {
      pageCount: layout.pageCount,
      archive: () => resolve(dir, "pack.zip"),
      bismillah: () =>
        JSON.parse(readFileSync(resolve(dir, "bismillah.json"), "utf8")),
    };
    layouts[layout.id] = () => textPacks[packId];
  }
  return { staticData: { textPacks, fontPacks: {}, layouts } };
});

import {
  clearPageCache,
  getBismillahFromJson,
  getPackIndexFromJson,
  getPageFromJson,
} from "./data-loader.rn";

afterEach(() => {
  loaderMocks.platformOS = "ios";
  loaderMocks.assetOverride = null;
  loaderMocks.fileReadSpy.mockClear();
  vi.unstubAllGlobals();
  clearPageCache();
});

describe("RN compressed archive data loader", () => {
  it.each(LAYOUT_IDS)(
    "extracts index, bismillah, and boundary pages from pack.zip for %s",
    async (layoutId) => {
      const descriptor = getLayout(layoutId)!;

      const bismillah = getBismillahFromJson(layoutId);
      expect(bismillah).toHaveLength(4);

      const index = await getPackIndexFromJson(layoutId);
      expect(index?.pageCount).toBe(604);
      expect(index?.ayahCount).toBe(descriptor.ayahCount);

      const page1 = await getPageFromJson(layoutId, 1);
      expect(page1?.pageNumber).toBe(1);
      expect(page1?.lines.length).toBeGreaterThan(0);

      const page604 = await getPageFromJson(layoutId, 604);
      expect(page604?.pageNumber).toBe(604);
      expect(page604?.lines.length).toBeGreaterThan(0);

      expect(await getPageFromJson(layoutId, 0)).toBeNull();
      expect(await getPageFromJson(layoutId, 605)).toBeNull();
    },
  );

  it("loads pack.zip via fetch on Web without invoking expo-file-system File", async () => {
    loaderMocks.platformOS = "web";
    const zipPath = resolve("src/data/packs/text/hafs-tanzil-604/pack.zip");
    const zipBytes = readFileSync(zipPath);
    const arrayBuffer = zipBytes.buffer.slice(
      zipBytes.byteOffset,
      zipBytes.byteOffset + zipBytes.byteLength,
    );
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => arrayBuffer,
    }));
    vi.stubGlobal("fetch", fetchMock);
    loaderMocks.assetOverride = {
      localUri: null,
      uri: "https://example.com/packs/hafs-tanzil-604/pack.zip",
    };

    const page1 = await getPageFromJson("hafs-tanzil-unicode", 1);
    expect(page1?.pageNumber).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/packs/hafs-tanzil-604/pack.zip",
    );
    expect(loaderMocks.fileReadSpy).not.toHaveBeenCalled();
  });

  it("throws on non-OK HTTP response when fetching pack.zip on Web", async () => {
    loaderMocks.platformOS = "web";
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 404,
      arrayBuffer: async () => new ArrayBuffer(0),
    }));
    vi.stubGlobal("fetch", fetchMock);
    loaderMocks.assetOverride = {
      localUri: null,
      uri: "https://example.com/missing/pack.zip",
    };

    await expect(
      getPageFromJson("hafs-tanzil-unicode", 1),
    ).rejects.toThrow("HTTP 404 loading pack archive");
    expect(loaderMocks.fileReadSpy).not.toHaveBeenCalled();
  });

  it.each([
    "http://localhost:8081/assets/pack.zip",
    "https://cdn.example.com/pack.zip",
    "/assets/pack.zip",
  ])("loads %s via fetch on native", async (uri) => {
    loaderMocks.platformOS = "ios";
    const zipPath = resolve("src/data/packs/text/hafs-tanzil-604/pack.zip");
    const zipBytes = readFileSync(zipPath);
    const arrayBuffer = zipBytes.buffer.slice(
      zipBytes.byteOffset,
      zipBytes.byteOffset + zipBytes.byteLength,
    );
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => arrayBuffer,
    }));
    vi.stubGlobal("fetch", fetchMock);
    loaderMocks.assetOverride = { localUri: uri, uri };

    const page1 = await getPageFromJson("hafs-tanzil-unicode", 1);
    expect(page1?.pageNumber).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(uri);
    expect(loaderMocks.fileReadSpy).not.toHaveBeenCalled();
  });
});
