import { existsSync, readdirSync, readFileSync } from "fs";
import { createHash } from "crypto";
import { join } from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAYOUT_IDS, defaultFontVariant, getLayout, getLayoutPageCount, getTextFontFamily, listFontVariants, listLayouts, requireLayout } from "../registry";
import { bundledLayoutIds } from "../registry/bundled";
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
import type { Line, Page } from "./types";

/** Pack page chunks carry the header's surah number on the line. */
type PackedLine = Line & { surahNumber?: number };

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
    expect(LAYOUT_IDS).toEqual(
      expect.arrayContaining([
        "hafs-tanzil-unicode",
        "hafs-madani-unicode",
        "warsh-azraq-qud-unicode",
        "warsh-azraq-madani-unicode",
      ]),
    );
    for (const id of LAYOUT_IDS) {
      const layout = getLayout(id)!;
      expect(layout.encoding, id).toBe("unicode");
      expect(layout.textEdition.length, id).toBeGreaterThan(0);
    }
    expect(() => requireLayout("hafs-v2")).toThrow(/Unknown mushaf layout/);
  });

  it("pairs each edition with its own text pack and the printed faces", () => {
    expect(getLayout("hafs-tanzil-unicode")!.text.id).toBe("hafs-tanzil-604");
    expect(getLayout("hafs-madani-unicode")!.text.id).toBe("hafs-madani-print-604");
    expect(getLayout("warsh-azraq-qud-unicode")!.text.id).toBe("warsh-v30-604");
    expect(getLayout("warsh-azraq-madani-unicode")!.text.id).toBe("warsh-v30-print-604");
    expect(getLayout("hafs-tanzil-unicode")!.fonts.text.id).toBe("hafs-text");
    expect(getLayout("warsh-azraq-qud-unicode")!.fonts.text.id).toBe("warsh-text");
    expect(getTextPackBaseUrl("hafs-tanzil-604")).toMatch(
      /\/src\/data\/packs\/text\/hafs-tanzil-604\/$/,
    );
  });

  it("draws the Tanzil edition with the face that renders U+06DF", () => {
    // KFGQPC Hafs V3 maps U+06DF (the Tanzil silent-letter mark) to a
    // placeholder outline, so it paints as a dotted-circle disc. The printed
    // edition keeps KFGQPC; only the ahkam edition moves to Scheherazade New.
    expect(getLayout("hafs-tanzil-unicode")!.fonts.text.variant).toBe("scheherazade-new");
    expect(getTextFontFamily("hafs-tanzil-unicode")).toBe("Scheherazade New");
    expect(getTextFontFamily("hafs-madani-unicode")).toBe("KFGQPC Hafs V3");
  });

  it("lists every face a layout can draw and which one it uses", () => {
    // KFGQPC Hafs V3 paints U+06DF as a placeholder disc, so the ahkam
    // edition does not offer it; the printed edition still ships it.
    expect(listFontVariants("hafs-tanzil-unicode").map(({ id }) => id)).toEqual([
      "amiri",
      "scheherazade-new",
      "noto-naskh-arabic",
    ]);
    expect(listFontVariants("hafs-madani-unicode").map(({ id }) => id)).toEqual([
      "kfgqpc-hafs-v30",
      "amiri",
      "scheherazade-new",
      "noto-naskh-arabic",
    ]);
    expect(listFontVariants("warsh-azraq-qud-unicode").map(({ id }) => id)).toEqual([
      "kfgqpc-warsh-v30",
    ]);
    expect(
      listFontVariants("warsh-azraq-madani-unicode").map(({ id }) => id),
    ).toEqual(["kfgqpc-warsh-v30"]);
    expect(listFontVariants("hafs-tanzil-unicode")[0]).toEqual({
      id: "amiri",
      family: "Amiri",
      label: "Amiri",
    });
    expect(defaultFontVariant("hafs-madani-unicode")).toBe("kfgqpc-hafs-v30");
    expect(defaultFontVariant("warsh-azraq-qud-unicode")).toBe("kfgqpc-warsh-v30");
    expect(getTextFontFamily("hafs-tanzil-unicode", "amiri")).toBe("Amiri");
    expect(getTextFontFamily("hafs-tanzil-unicode", "noto-naskh-arabic")).toBe(
      "Noto Naskh Arabic",
    );
    // An unknown id falls back to the layout's face, never to the pack default.
    expect(getTextFontFamily("hafs-tanzil-unicode", "missing")).toBe("Scheherazade New");
    // The printed edition can use any face its pack ships.
    expect(getTextFontFamily("hafs-madani-unicode", "amiri")).toBe("Amiri");
  });

  it("ships no per-page layout and no ahkam switch", () => {
    for (const id of LAYOUT_IDS) {
      expect(getLayout(id)!.fonts.text.strategy, id).toBe("single");
      expect((getLayout(id) as { tajweed?: unknown }).tajweed, id).toBeUndefined();
    }
  });

  it("falls back to a sane page count for an unknown layout", () => {
    expect(getLayoutPageCount("not-a-layout")).toBe(604);
  });
});

describe("pack artifacts", () => {
  it("ships one copy of the shared QCF text", () => {
    const root = join(process.cwd(), "src/data");
    expect(existsSync(join(root, "packs/text/hafs-tanzil-604/pages/001.json"))).toBe(true);
    expect(existsSync(join(root, "pages"))).toBe(false);
    expect(existsSync(join(root, "packs/text/hafs-madani-print-604/pages/604.json"))).toBe(true);
  });

  // These two tests hash ~1,800 files; the 5 s default is not enough on a
  // cold cache or a busy disk.
  it("ships a manifest, an index and one chunk per page", () => {
    for (const layout of bundledLayoutIds()) {
      const manifest = manifestOf(layout);
      const index = indexOf(layout);
      const descriptor = getLayout(layout)!;

      expect(manifest.pack).toBe(descriptor.text.id);
      // Every edition ships: the QUD corpus is released by project decision
      // 2026-12-11, with its licence position recorded in the manifest.
      expect(manifest.public).toBe(true);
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
    for (const layout of bundledLayoutIds()) {
      const manifest = manifestOf(layout);
      for (const file of [manifest.index, ...manifest.pages]) {
        const buffer = readFileSync(packFile(layout, file.path));
        expect(SHA(buffer)).toBe(file.sha256);
        expect(buffer.byteLength).toBe(file.bytes);
      }
    }
  }, 30_000);

  it("builds URLs from the pack root", () => {
    const base = getPackBaseUrl("hafs-tanzil-unicode");
    expect(base.endsWith("/")).toBe(true);
    // Each edition has its own pack, so the roots differ.
    expect(getPackBaseUrl("hafs-madani-unicode")).not.toBe(base);
    expect(getPageChunkUrl("hafs-tanzil-unicode", 7)).toBe(base + "pages/007.json");
    expect(getPageChunkUrl("hafs-tanzil-unicode", 604)).toBe(base + "pages/604.json");
  });
});

describe("chunk loader", () => {
  it("bounds pages by the shared pack, not the layout id", async () => {
    serveDisk();
    const descriptor = getLayout("hafs-madani-unicode")!;
    const originalCount = descriptor.pageCount;
    try {
      descriptor.pageCount = 603;
      expect(await loadPage("hafs-madani-unicode", 604)).not.toBeNull();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      descriptor.pageCount = 605;
      expect(await loadPage("hafs-madani-unicode", 605)).toBeNull();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect((await getFirstVerseOfPage(1, "hafs-tanzil-unicode"))!.verse).toBe(1);
    } finally {
      descriptor.pageCount = originalCount;
    }
  });

  it("loads one page without touching the rest of the pack", async () => {
    serveDisk();
    const page = await loadPage("hafs-tanzil-unicode", 3);
    expect(page?.pageNumber).toBe(3);
    expect(page?.lines.length).toBeGreaterThan(0);
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it("memoises a page inside a layout", async () => {
    serveDisk();
    await loadPage("hafs-tanzil-unicode", 10);
    await loadPage("hafs-tanzil-unicode", 10);
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
  });

  it("returns null outside the page range without fetching", async () => {
    serveDisk();
    expect(await loadPage("hafs-tanzil-unicode", 0)).toBeNull();
    expect(await loadPage("hafs-tanzil-unicode", 605)).toBeNull();
    expect(await loadPage("hafs-tanzil-unicode", 1.5)).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("keeps loadPages(layout, page) compatible", async () => {
    serveDisk();
    const page = await loadPages("hafs-tanzil-unicode", 2);
    expect((page as Page).pageNumber).toBe(2);
  });
});

describe("verse lookup", () => {
  it("resolves a verse through the index and fetches two files", async () => {
    serveDisk();
    const { page, verseLocation } = await getPageForVerse("1:1", "hafs-tanzil-unicode");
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
    const { page, verseLocation } = await getPageForVerse("115:1", "hafs-tanzil-unicode");
    expect(page).toBeNull();
    expect(verseLocation).toBeNull();
  });

  it("reports neighbours and the surah span from the pack", async () => {
    serveDisk();
    const navigation = await getNavigation(1, "hafs-tanzil-unicode");
    expect(navigation.prevPage).toBeNull();
    expect(navigation.nextPage).toBe(2);
    expect(navigation.surahStartPage).toBe(1);
    expect(navigation.surahEndPage).toBe(1);
  });
});

describe("integrity modes", () => {
  it("does not fetch the manifest when integrity is off", async () => {
    serveDisk();
    await loadPage("hafs-tanzil-unicode", 1);
    const calls = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => String(call[0]),
    );
    expect(calls.some((url) => url.endsWith("manifest.json"))).toBe(false);
  });

  it("accepts matching bytes in strict mode", async () => {
    serveDisk();
    setDataIntegrity("strict");
    await expect(loadPage("hafs-tanzil-unicode", 1)).resolves.toMatchObject({ pageNumber: 1 });
  });

  it("throws on a tampered chunk in strict mode", async () => {
    const original = readFileSync(packFile("hafs-tanzil-unicode", "pages/001.json"));
    globalThis.fetch = vi.fn(async (input: URL | string) => {
      const url = String(input);
      if (url.endsWith("manifest.json")) {
        return new Response(readFileSync(packFile("hafs-tanzil-unicode", "manifest.json")), { status: 200 });
      }
      if (url.endsWith("pages/001.json")) {
        return new Response(original.toString("utf8").replace("1", "2"), { status: 200 });
      }
      return new Response("not found", { status: 404 });
    }) as unknown as typeof fetch;

    setDataIntegrity("strict");
    await expect(loadPage("hafs-tanzil-unicode", 1)).rejects.toThrow(/integrity/i);
  });
});

describe("data base URL", () => {
  it("rewrites pack URLs to a self-hosted root", () => {
    setDataBaseUrl("https://cdn.example/quran");
    expect(getDataBaseUrl()).toBe("https://cdn.example/quran/");
    expect(getPageChunkUrl("hafs-tanzil-unicode", 1)).toBe(
      "https://cdn.example/quran/hafs-tanzil-604/pages/001.json",
    );
    setDataBaseUrl(null);
    expect(getPageChunkUrl("hafs-tanzil-unicode", 1)).toMatch(
      /\/src\/data\/packs\/text\/hafs-tanzil-604\/pages\/001\.json$/,
    );
  });

  it("reads a page from the new root after switching sources", async () => {
    serveDisk();
    const bundledUrl = getPageChunkUrl("hafs-tanzil-unicode", 1);
    expect(await loadPage("hafs-tanzil-unicode", 1)).toMatchObject({ pageNumber: 1 });

    setDataBaseUrl("https://cdn.example/src/data/packs/text");
    expect(await loadPage("hafs-tanzil-unicode", 1)).toMatchObject({ pageNumber: 1 });
    const calls = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls.map(([url]) => url)).toEqual([
      bundledUrl,
      "https://cdn.example/src/data/packs/text/hafs-tanzil-604/pages/001.json",
    ]);
  });

  it("loads the index, manifest and bismillah from the new root", async () => {
    serveDisk();
    const index = await loadPackIndex("hafs-tanzil-unicode");
    const manifest = await loadPackManifest("hafs-tanzil-unicode");
    const words = await getBismillahWords("hafs-tanzil-unicode");

    setDataBaseUrl("https://cdn.example/src/data/packs/text");
    expect(await loadPackIndex("hafs-madani-unicode")).not.toBe(index);
    expect(await loadPackManifest("hafs-madani-unicode")).not.toBe(manifest);
    expect(await getBismillahWords("hafs-madani-unicode")).not.toBe(words);
    const calls = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls;
    const root = "https://cdn.example/src/data/packs/text/hafs-madani-print-604/";
    expect(calls.slice(3).map(([url]) => url)).toEqual([
      root + "index.json",
      root + "manifest.json",
      root + "bismillah.json",
    ]);
  });

  it("verifies an in-flight page against the manifest from its original root", async () => {
    serveDisk();
    const fetch = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const bundledRoot = getPackBaseUrl("hafs-tanzil-unicode");
    setDataIntegrity("strict");
    const page = loadPage("hafs-tanzil-unicode", 1);

    setDataBaseUrl("https://cdn.example/src/data/packs/text");
    await expect(page).resolves.toMatchObject({ pageNumber: 1 });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      bundledRoot + "pages/001.json",
      bundledRoot + "manifest.json",
    ]);
  });
});

describe("bismillah cache", () => {
  it("falls back to 1:1 when the pack has no bismillah file", async () => {
    serveDisk();
    const fetch = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    // First attempt is bismillah.json; the fallback reads page 1.
    fetch.mockResolvedValueOnce(new Response("not found", { status: 404 }));
    await expect(getBismillahWords("hafs-tanzil-unicode")).resolves.toHaveLength(4);
    await expect(getBismillahWords("hafs-tanzil-unicode")).resolves.toHaveLength(4);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("serves the printed basmala for Warsh, not 1:1", async () => {
    serveDisk();
    const words = await getBismillahWords("warsh-azraq-qud-unicode");
    const text = words.map((word) => word.text).join(" ");
    // The Warsh print opens with the basmala, not Al-Fatiha's "الحمد لله".
    expect(text.startsWith("بِس")).toBe(true);
    expect(text).not.toContain("حَمْدُ");

    const page = await loadPage("warsh-azraq-qud-unicode", 1);
    const ayahOne = (page?.lines ?? [])
      .flatMap((line) => line.words)
      .filter(
        (word) =>
          word.surah === 1 && word.verse === 1 && word.charType === "word",
      )
      .slice(0, 4)
      .map((word) => word.text);
    expect(words.map((word) => word.text)).not.toEqual(ayahOne);
  });

  it("does not restore bismillah words from a request cleared in flight", async () => {
    serveDisk();
    const fetch = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const pending = getBismillahWords("hafs-tanzil-unicode");
    clearBismillahCache("hafs-madani-unicode");
    await expect(pending).resolves.toHaveLength(4);
    clearCache("hafs-madani-unicode");

    await expect(getBismillahWords("hafs-madani-unicode")).resolves.toHaveLength(4);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("pack headers and basmala", () => {
  it("labels every surah header with the surah it opens", () => {
    for (const layout of LAYOUT_IDS) {
      const dir = packFile(layout, "pages");
      for (const file of readdirSync(dir)) {
        const page = JSON.parse(
          readFileSync(join(dir, file), "utf8"),
        ) as { pageNumber: number; lines: PackedLine[] };
        page.lines.forEach((line, index) => {
          if (line.lineType !== "header") return;
          const next = page.lines
            .slice(index + 1)
            .find((candidate) => candidate.metadata?.chapterId || candidate.words.length);
          const owner =
            next?.metadata?.chapterId ?? next?.words[0]?.surah;
          expect(
            line.surahNumber,
            `${layout} page ${page.pageNumber}`,
          ).toBe(owner);
        });
      }
    }
  }, 30_000);

  it("ships a four-word basmala in every pack", () => {
    for (const layout of LAYOUT_IDS) {
      const file = JSON.parse(
        readFileSync(packFile(layout, "bismillah.json"), "utf8"),
      ) as { words: { text: string; surah: number; verse: number }[] };
      expect(file.words, layout).toHaveLength(4);
      expect(file.words[0].text.startsWith("بِس")).toBe(true);
      for (const word of file.words) {
        expect(word.surah).toBe(1);
        expect(word.verse).toBe(1);
      }
    }
  });
});
