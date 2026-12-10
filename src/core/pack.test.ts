import { existsSync, readFileSync } from "fs";
import { createHash } from "crypto";
import { join } from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAYOUT_IDS, getLayout, getLayoutPageCount, listLayouts } from "../registry";
import { serveDisk } from "../test/serve-disk";
import { clearBismillahCache, getBismillahWords } from "./bismillah";
import {
  clearCache,
  loadPage,
  loadPages,
} from "./data-loader";
import { getFirstVerseOfPage, getPageForVerse, getNavigation } from "./lookup";
import {
  clearPackCache,
  getDataBaseUrl,
  getPageChunkUrl,
  getTextPackBaseUrl,
  getTextPackId,
  getTextPackPageCount,
  loadPackIndex,
  loadPackManifest,
  setDataBaseUrl,
  setDataIntegrity,
} from "./packs";
import { getPackBaseUrl } from "./static/data";
import type { PackIndex, PackManifest } from "./packs";
import type { Page } from "./types";

const SHA = (buffer: Buffer) => createHash("sha256").update(buffer).digest("hex");

// jsdom rewrites import.meta.url to an http URL, so resolve against the
// project root instead of the module URL.
const packFile = (layout: string, ...parts: string[]) =>
  join(process.cwd(), "src/data/packs/text", getTextPackId(layout), ...parts);

function manifestOf(layout: string): PackManifest {
  return JSON.parse(readFileSync(packFile(layout, "manifest.json"), "utf8")) as PackManifest;
}

function indexOf(layout: string): PackIndex {
  return JSON.parse(readFileSync(packFile(layout, "index.json"), "utf8")) as PackIndex;
}

beforeEach(() => {
  clearCache();
  clearPackCache();
  clearBismillahCache();
  setDataIntegrity("off");
  setDataBaseUrl(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  setDataBaseUrl(null);
  setDataIntegrity("off");
});

describe("layout registry", () => {
  it("describes every compiled layout", () => {
    const layouts = listLayouts();
    expect(layouts).toHaveLength(LAYOUT_IDS.length);
    for (const layout of layouts) {
      expect(layout.id).toBe(layout.id.toLowerCase());
      expect(layout.pageCount).toBeGreaterThan(0);
      expect(layout.ayahCount).toBeGreaterThan(0);
      expect(layout.text.version).toBe("1.0.0");
      expect(layout.fonts.text.id).not.toBe("");
      expect(["per-page", "single"]).toContain(layout.fonts.text.strategy);
    }
  });

  it("keeps every shipped layout addressable", () => {
    expect(LAYOUT_IDS).toEqual([
      "hafs-v2",
      "hafs-v4",
      "hafs-unicode",
      "hafs-uthmani",
      "warsh-azraq-unicode",
    ]);
    expect(getLayout("hafs-v2")?.encoding).toBe("qcf-v2");
    expect(getLayout("hafs-unicode")?.encoding).toBe("unicode");
    expect(getLayout("hafs-uthmani")?.encoding).toBe("uthmani");
    expect(getLayout("warsh-azraq-unicode")?.riwaya).toBe("warsh");
  });

  it("gives Warsh its own text pack and printed faces", () => {
    expect(getLayout("warsh-azraq-unicode")!.text.id).toBe(
      "warsh-madani-604-unicode",
    );
    expect(getLayout("warsh-azraq-unicode")!.fonts.text.id).toBe("warsh-text");
  });

  it("gives the Uthmani layout its own text pack and the shared faces", () => {
    expect(getLayout("hafs-uthmani")!.text.id).toBe("hafs-uthmani-604");
    expect(getLayout("hafs-uthmani")!.fonts.text.id).toBe("hafs-unicode-text");
  });

  it("points both QCF layouts at one text pack", () => {
    expect(getLayout("hafs-v2")!.text.id).toBe("hafs-madani-604");
    expect(getLayout("hafs-v4")!.text.id).toBe("hafs-madani-604");
    expect(getTextPackBaseUrl("hafs-madani-604")).toMatch(
      /\/src\/data\/packs\/text\/hafs-madani-604\/$/,
    );
  });

  it("points the open-face layout at the printed Unicode pack", () => {
    expect(getLayout("hafs-unicode")!.text.id).toBe("hafs-madani-604-unicode");
    expect(getLayout("hafs-unicode")!.tajweed).toBeUndefined();
  });

  it("falls back to a sane page count for an unknown layout", () => {
    expect(getLayoutPageCount("not-a-layout")).toBe(604);
  });
});

describe("pack artifacts", () => {
  it("ships one copy of the shared QCF text", () => {
    const root = join(process.cwd(), "src/data");
    expect(existsSync(join(root, "packs/text/hafs-madani-604/pages/001.json"))).toBe(true);
    expect(existsSync(join(root, "pages"))).toBe(false);
    expect(existsSync(join(root, "packs/text/hafs-madani-604-unicode/pages/604.json"))).toBe(true);
  });

  // These two tests hash ~1,800 files; the 5 s default is not enough on a
  // cold cache or a busy disk.
  it("ships a manifest, an index and one chunk per page", () => {
    for (const layout of LAYOUT_IDS) {
      const manifest = manifestOf(layout);
      const index = indexOf(layout);
      const descriptor = getLayout(layout)!;

      expect(manifest.pack).toBe(descriptor.text.id);
      // The Warsh corpus has no licence, so that pack is built but not
      // published. Everything Hafs ships.
      expect(manifest.public).toBe(descriptor.riwaya === "hafs");
      expect(manifest.format).toBe(1);
      expect(manifest.pages).toHaveLength(descriptor.pageCount);
      expect(manifest.totals.pages).toBe(descriptor.pageCount);
      expect(getTextPackPageCount(layout)).toBe(manifest.totals.pages);
      expect(index.pageCount).toBe(descriptor.pageCount);
      expect(index.ayahCount).toBe(descriptor.ayahCount);
      expect(index.surahs).toHaveLength(114);
      expect(existsSync(packFile(layout, "pages.json"))).toBe(false);
    }
  }, 30_000);

  it("matches every recorded SHA-256", () => {
    for (const layout of LAYOUT_IDS) {
      const manifest = manifestOf(layout);
      for (const file of [manifest.index, ...manifest.pages]) {
        const buffer = readFileSync(packFile(layout, file.path));
        expect(SHA(buffer)).toBe(file.sha256);
        expect(buffer.byteLength).toBe(file.bytes);
      }
    }
  }, 30_000);

  it("builds URLs from the pack root", () => {
    const base = getPackBaseUrl("hafs-v2");
    expect(base.endsWith("/")).toBe(true);
    expect(getPackBaseUrl("hafs-v4")).toBe(base);
    expect(getPageChunkUrl("hafs-v2", 7)).toBe(base + "pages/007.json");
    expect(getPageChunkUrl("hafs-v2", 604)).toBe(base + "pages/604.json");
  });
});

describe("chunk loader", () => {
  it("bounds pages by the shared pack, not the layout id", async () => {
    serveDisk();
    const descriptor = getLayout("hafs-v4")!;
    const originalCount = descriptor.pageCount;
    try {
      descriptor.pageCount = 603;
      expect(await loadPage("hafs-v4", 604)).not.toBeNull();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      descriptor.pageCount = 605;
      expect(await loadPage("hafs-v4", 605)).toBeNull();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect((await getFirstVerseOfPage(1, "hafs-v2"))!.verse).toBe(1);
    } finally {
      descriptor.pageCount = originalCount;
    }
  });

  it("loads one page without touching the rest of the pack", async () => {
    serveDisk();
    const page = await loadPage("hafs-v2", 3);
    expect(page?.pageNumber).toBe(3);
    expect(page?.lines.length).toBeGreaterThan(0);
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it("memoises a page across layouts sharing the text pack", async () => {
    serveDisk();
    await Promise.all([loadPage("hafs-v2", 10), loadPage("hafs-v4", 10)]);
    await loadPage("hafs-v2", 10);
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it("returns null outside the page range without fetching", async () => {
    serveDisk();
    expect(await loadPage("hafs-v2", 0)).toBeNull();
    expect(await loadPage("hafs-v2", 605)).toBeNull();
    expect(await loadPage("hafs-v2", 1.5)).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("keeps loadPages(layout, page) compatible", async () => {
    serveDisk();
    const page = await loadPages("hafs-unicode", 2);
    expect((page as Page).pageNumber).toBe(2);
  });
});

describe("verse lookup", () => {
  it("resolves a verse through the index and fetches two files", async () => {
    serveDisk();
    const { page, verseLocation } = await getPageForVerse("1:1", "hafs-v2");
    expect(page?.pageNumber).toBe(1);
    expect(verseLocation).toMatchObject({
      surah: 1,
      verse: 1,
      pageNumber: 1,
      wordPosition: 1,
    });
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(2);
  });

  it("returns nothing for a verse outside the layout's ayah space", async () => {
    serveDisk();
    const { page, verseLocation } = await getPageForVerse("115:1", "hafs-v2");
    expect(page).toBeNull();
    expect(verseLocation).toBeNull();
  });

  it("reports neighbours and the surah span from the pack", async () => {
    serveDisk();
    const navigation = await getNavigation(1, "hafs-v2");
    expect(navigation.prevPage).toBeNull();
    expect(navigation.nextPage).toBe(2);
    expect(navigation.surahStartPage).toBe(1);
    expect(navigation.surahEndPage).toBe(1);
  });
});

describe("integrity modes", () => {
  it("does not fetch the manifest when integrity is off", async () => {
    serveDisk();
    await loadPage("hafs-v2", 1);
    const calls = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => String(call[0]),
    );
    expect(calls.some((url) => url.endsWith("manifest.json"))).toBe(false);
  });

  it("accepts matching bytes in strict mode", async () => {
    serveDisk();
    setDataIntegrity("strict");
    await expect(loadPage("hafs-v2", 1)).resolves.toMatchObject({ pageNumber: 1 });
  });

  it("throws on a tampered chunk in strict mode", async () => {
    const original = readFileSync(packFile("hafs-v2", "pages/001.json"));
    globalThis.fetch = vi.fn(async (input: URL | string) => {
      const url = String(input);
      if (url.endsWith("manifest.json")) {
        return new Response(readFileSync(packFile("hafs-v2", "manifest.json")), { status: 200 });
      }
      if (url.endsWith("pages/001.json")) {
        return new Response(original.toString("utf8").replace("1", "2"), { status: 200 });
      }
      return new Response("not found", { status: 404 });
    }) as unknown as typeof fetch;

    setDataIntegrity("strict");
    await expect(loadPage("hafs-v2", 1)).rejects.toThrow(/integrity/i);
  });
});

describe("data base URL", () => {
  it("rewrites pack URLs to a self-hosted root", () => {
    setDataBaseUrl("https://cdn.example/quran");
    expect(getDataBaseUrl()).toBe("https://cdn.example/quran/");
    expect(getPageChunkUrl("hafs-v2", 1)).toBe(
      "https://cdn.example/quran/hafs-madani-604/pages/001.json",
    );
    setDataBaseUrl(null);
    expect(getPageChunkUrl("hafs-v2", 1)).toMatch(
      /\/src\/data\/packs\/text\/hafs-madani-604\/pages\/001\.json$/,
    );
  });

  it("reads a page from the new root after switching sources", async () => {
    serveDisk();
    const bundledUrl = getPageChunkUrl("hafs-v2", 1);
    expect(await loadPage("hafs-v2", 1)).toMatchObject({ pageNumber: 1 });

    setDataBaseUrl("https://cdn.example/src/data/packs/text");
    expect(await loadPage("hafs-v2", 1)).toMatchObject({ pageNumber: 1 });
    const calls = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls.map(([url]) => url)).toEqual([
      bundledUrl,
      "https://cdn.example/src/data/packs/text/hafs-madani-604/pages/001.json",
    ]);
  });

  it("loads the index, manifest and bismillah from the new root", async () => {
    serveDisk();
    const index = await loadPackIndex("hafs-v2");
    const manifest = await loadPackManifest("hafs-v2");
    const words = await getBismillahWords("hafs-v2");

    setDataBaseUrl("https://cdn.example/src/data/packs/text");
    expect(await loadPackIndex("hafs-v4")).not.toBe(index);
    expect(await loadPackManifest("hafs-v4")).not.toBe(manifest);
    expect(await getBismillahWords("hafs-v4")).not.toBe(words);
    const calls = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls;
    const root = "https://cdn.example/src/data/packs/text/hafs-madani-604/";
    expect(calls.slice(3).map(([url]) => url)).toEqual([
      root + "index.json",
      root + "manifest.json",
      root + "pages/001.json",
    ]);
  });

  it("verifies an in-flight page against the manifest from its original root", async () => {
    serveDisk();
    const fetch = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const bundledRoot = getPackBaseUrl("hafs-v2");
    setDataIntegrity("strict");
    const page = loadPage("hafs-v2", 1);

    setDataBaseUrl("https://cdn.example/src/data/packs/text");
    await expect(page).resolves.toMatchObject({ pageNumber: 1 });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      bundledRoot + "pages/001.json",
      bundledRoot + "manifest.json",
    ]);
  });
});

describe("bismillah cache", () => {
  it("retries after a missing first page", async () => {
    serveDisk();
    const fetch = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    fetch.mockResolvedValueOnce(new Response("not found", { status: 404 }));
    await expect(getBismillahWords("hafs-v2")).resolves.toEqual([]);
    await expect(getBismillahWords("hafs-v2")).resolves.toHaveLength(4);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not restore bismillah words from a request cleared in flight", async () => {
    serveDisk();
    const fetch = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const pending = getBismillahWords("hafs-v2");
    clearBismillahCache("hafs-v4");
    await expect(pending).resolves.toHaveLength(4);
    clearCache("hafs-v4");

    await expect(getBismillahWords("hafs-v4")).resolves.toHaveLength(4);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
