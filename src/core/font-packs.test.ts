import { createHash } from "crypto";
import { readFileSync } from "fs";
import { resolve } from "path";
import { afterEach, expect, it, vi } from "vitest";
import { getLayout, LAYOUT_IDS } from "../registry";
import { getFontUrl } from "./font-loader";
import { getFontPackBaseUrl, loadFontPack, pickFontVariant, type FontPackManifest } from "./font-packs";

const packIds = [
  "hafs-qcf-v2-pages",
  "hafs-qcf-v4-pages",
  "hafs-unicode-text",
  "ayah-quran-2",
];

function packFile(packId: string, file: string): string {
  return resolve("src/data/packs/fonts", packId, file);
}

function loadManifestSync(packId: string): FontPackManifest {
  return JSON.parse(readFileSync(packFile(packId, "manifest.json"), "utf8"));
}

afterEach(() => vi.unstubAllGlobals());

it("ships a manifest for every referenced font pack", () => {
  for (const layout of LAYOUT_IDS) {
    const { fonts } = getLayout(layout)!;
    expect(fonts.text, layout).toBeDefined();
    for (const ref of [fonts.text, fonts.ayah]) {
      if (!ref) continue;
      const manifest = loadManifestSync(ref.id);
      expect(manifest.pack).toBe(ref.id);
      expect(manifest.version).toBe(ref.version);
      expect(manifest.public).toBe(true);
      if (manifest.strategy === "single") {
        expect(manifest.variants.some((v) => v.id === manifest.default)).toBe(true);
      }
    }
  }
});

it("hashes every font file it lists", () => {
  for (const packId of packIds) {
    const manifest = loadManifestSync(packId);
    const files = manifest.strategy === "single" ? manifest.variants : manifest.files;
    for (const { file, bytes, sha256 } of files) {
      const buffer = readFileSync(packFile(packId, file));
      expect(buffer.byteLength, file).toBe(bytes);
      expect(createHash("sha256").update(buffer).digest("hex"), file).toBe(sha256);
    }
  }
});

it("lists all 604 pages for both platforms in each per-page pack", () => {
  const expectedPages = Array.from({ length: 604 }, (_, index) => index + 1);
  for (const packId of ["hafs-qcf-v2-pages", "hafs-qcf-v4-pages"]) {
    const manifest = loadManifestSync(packId);
    expect(manifest.strategy).toBe("per-page");
    if (manifest.strategy !== "per-page") throw new Error(`${packId} is not per-page`);
    expect(manifest.files).toHaveLength(1208);
    for (const platform of ["web", "rn"]) {
      const pages = manifest.files
        .filter((entry) => entry.platform === platform)
        .map((entry) => entry.page)
        .sort((a, b) => a - b);
      expect(pages).toEqual(expectedPages);
    }
  }
});

it("records the source of each page font", () => {
  for (const packId of ["hafs-qcf-v2-pages", "hafs-qcf-v4-pages"]) {
    const manifest = loadManifestSync(packId);
    if (manifest.strategy !== "per-page") throw new Error(`${packId} is not per-page`);
    for (const { platform, file, source } of manifest.files) {
      const expected = platform === "web"
        ? /^https:\/\/.+\.woff2$/
        : /^(https:\/\/.+\.ttf|converted from https:\/\/.+\.woff2 \(.+\))$/;
      expect(source, file).toMatch(expected);
    }
  }
});

it("resolves per-page URLs through the layout's font pack", () => {
  expect(getFontUrl("hafs-v2", 1)).toMatch(/\/hafs-qcf-v2-pages\/web\/p1\.woff2$/);
  expect(getFontUrl("hafs-v4", 604)).toMatch(/\/hafs-qcf-v4-pages\/web\/p604\.woff2$/);
  expect(() => getFontUrl("hafs-v4", 605)).toThrow("Font not found");
  expect(() => getFontUrl("hafs-unicode", 1)).toThrow("Font not found");
});

it("loads the manifest for the requested pack version", async () => {
  const ref = { id: "hafs-unicode-text", version: "1.0.0" };
  const manifest = loadManifestSync(ref.id);
  const fetch = vi.fn(async () => new Response(JSON.stringify(manifest)));
  vi.stubGlobal("fetch", fetch);
  expect(getFontPackBaseUrl(ref.id)).toMatch(/\/packs\/fonts\/hafs-unicode-text\/$/);
  await expect(loadFontPack(ref)).resolves.toEqual(manifest);
  await expect(loadFontPack({ ...ref, version: "2.0.0" })).resolves.toBeNull();
  await expect(loadFontPack({ id: "missing", version: "1.0.0" })).resolves.toBeNull();
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    `${getFontPackBaseUrl(ref.id)}manifest.json`,
  );
});

it("resolves the pack root and relative font URLs beside a fingerprinted manifest", async () => {
  const NativeURL = URL;
  const fingerprinted = "https://example.com/app/assets/manifest-A1B2.json";
  vi.resetModules();
  vi.stubGlobal("URL", class extends NativeURL {
    constructor(url: string | URL, base?: string | URL) {
      super(
        /\/hafs-qcf-v2-pages\/manifest\.json(?:\?.*)?$/.test(String(url))
          ? fingerprinted
          : url,
        base,
      );
    }
  });

  const { getFontPackBaseUrl } = await import("./font-packs");
  const root = getFontPackBaseUrl("hafs-qcf-v2-pages");
  expect(root).toBe("https://example.com/app/assets/");
  expect(new NativeURL("web/p1.woff2", root).href).toBe(
    "https://example.com/app/assets/web/p1.woff2",
  );
});

it("picks the default variant when the requested id is absent", () => {
  const manifest = loadManifestSync("hafs-unicode-text");
  expect(pickFontVariant(manifest).id).toBe("digitalkhatt-madina");
  expect(pickFontVariant(manifest, "missing").id).toBe("digitalkhatt-madina");
  expect(() => pickFontVariant(loadManifestSync("hafs-qcf-v2-pages"))).toThrow();
});
