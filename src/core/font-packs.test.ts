import { createHash } from "crypto";
import { readFileSync } from "fs";
import { basename, resolve } from "path";
import { afterEach, expect, it, vi } from "vitest";
import { getLayout, LAYOUT_IDS } from "../registry";
import { serveDisk } from "../test/serve-disk";
import { getFontUrl } from "./font-loader";
import { getFontFileUrl, loadFontPack, pickFontVariant, type FontPackManifest } from "./font-packs";
import type { PackManifest } from "./packs";
import type { Page } from "./types";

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

function textCodepoints(packId: string): Set<string> {
  const dir = resolve("src/data/packs/text", packId);
  const manifest: PackManifest = JSON.parse(readFileSync(resolve(dir, "manifest.json"), "utf8"));
  const codepoints = new Set<string>();
  for (const { path } of manifest.pages) {
    const page: Page = JSON.parse(readFileSync(resolve(dir, path), "utf8"));
    for (const { words } of page.lines) {
      for (const { charType, text } of words) {
        if (charType !== "word") continue;
        for (const character of Array.from(text)) codepoints.add(character);
      }
    }
  }
  return codepoints;
}

function singleVariants(packId: string) {
  const manifest = loadManifestSync(packId);
  if (manifest.strategy !== "single") throw new Error(`${packId} is not single-face`);
  return manifest.variants;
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
  serveDisk();
  await expect(loadFontPack(ref)).resolves.toEqual(manifest);
  await expect(loadFontPack({ ...ref, version: "2.0.0" })).resolves.toBeNull();
  await expect(loadFontPack({ id: "missing", version: "1.0.0" })).resolves.toBeNull();
  expect(globalThis.fetch).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(/\/packs\/fonts\/hafs-unicode-text\/manifest\.json$/),
  );
});

it("serves the manifest bytes from each single-face and boundary page font URL", async () => {
  serveDisk();
  for (const packId of packIds) {
    const manifest = loadManifestSync(packId);
    const entries = manifest.strategy === "single"
      ? manifest.variants.map((variant) => ({ key: variant.id, file: variant.file, sha256: variant.sha256 }))
      : [1, 604].map((page) => {
          const entry = manifest.files.find((file) => file.platform === "web" && file.page === page);
          if (!entry) throw new Error(`${packId}: missing web font for page ${page}`);
          return { key: page, file: entry.file, sha256: entry.sha256 };
        });
    for (const { key, file, sha256 } of entries) {
      const url = getFontFileUrl(packId, key);
      expect(basename(new URL(url).pathname)).toBe(basename(file));
      const response = await fetch(url);
      expect(response.status, url).toBe(200);
      const bytes = Buffer.from(await response.arrayBuffer());
      expect(createHash("sha256").update(bytes).digest("hex"), url).toBe(sha256);
    }
  }
});

it("reports the pack and key for a missing font URL", () => {
  expect(() => getFontFileUrl("missing-pack", 1)).toThrow("Font not found: missing-pack/1");
  expect(() => getFontFileUrl("hafs-qcf-v2-pages", 605)).toThrow("Font not found: hafs-qcf-v2-pages/605");
});

it("picks the default variant when the requested id is absent", () => {
  const manifest = loadManifestSync("hafs-unicode-text");
  expect(pickFontVariant(manifest).id).toBe("digitalkhatt-madina");
  expect(pickFontVariant(manifest, "missing").id).toBe("digitalkhatt-madina");
  expect(() => pickFontVariant(loadManifestSync("hafs-qcf-v2-pages"))).toThrow();
});

it("offers every complete face and withholds every incomplete one", () => {
  const required = textCodepoints("hafs-madani-604-unicode"); // excludes charType "end"
  for (const { id, coverage, selectable } of singleVariants("hafs-unicode-text")) {
    expect(coverage!.required, id).toBe(required.size);
    // `selectable` is pinned by value, not by `!== false`: a builder that omits the
    // flag for complete faces would leave `undefined` there and still read as
    // selectable to every `!== false` consumer.
    if (coverage!.missing.length === 0) {
      expect(selectable, id).toBe(true);
      expect(coverage!.present, id).toBe(required.size);
    } else {
      expect(selectable, id).toBe(false);
    }
  }
});

it("marks an incomplete face unselectable and records its missing marks", () => {
  const required = textCodepoints("hafs-madani-604-unicode");
  const variants = singleVariants("hafs-unicode-text");
  const digitalkhatt = variants.find(({ id }) => id === "digitalkhatt-madina");
  expect(digitalkhatt?.coverage).toEqual({
    required: required.size,
    present: required.size - 5,
    missing: ["U+0656", "U+0657", "U+065E", "U+06E4", "U+06EA"],
  });
  expect(digitalkhatt?.selectable).toBe(false);
  expect(variants.filter(({ selectable }) => selectable !== false).map(({ id }) => id)).toEqual(["amiri"]);
});

it("falls back to the default for an unknown variant", () => {
  const manifest = loadManifestSync("hafs-unicode-text");
  expect(pickFontVariant(manifest, "does-not-exist").id).toBe("digitalkhatt-madina");
  expect(pickFontVariant(manifest, "amiri").id).toBe("amiri");
});

it("never selects an unselectable variant", () => {
  const manifest = loadManifestSync("hafs-unicode-text");
  if (manifest.strategy !== "single") throw new Error(`${manifest.pack} is not single-face`);
  const broken = {
    ...manifest,
    variants: manifest.variants.map((v) => ({ ...v, selectable: false })),
  };
  expect(pickFontVariant(broken, "amiri").id).toBe("digitalkhatt-madina");
});

it("warns once per pack and requested variant on fallback", () => {
  const text = loadManifestSync("hafs-unicode-text");
  const ayah = loadManifestSync("ayah-quran-2");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    pickFontVariant(text);
    pickFontVariant(text, "missing-face");
    pickFontVariant(text, "missing-face");
    pickFontVariant(text, "another-missing-face");
    pickFontVariant(ayah, "missing-face");
    expect(warn).toHaveBeenCalledTimes(3);
  } finally {
    warn.mockRestore();
  }
});
