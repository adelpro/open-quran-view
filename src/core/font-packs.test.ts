import { createHash } from "crypto";
import { readFileSync } from "fs";
import { basename, resolve } from "path";
import { afterEach, expect, it, vi } from "vitest";
import { getLayout, LAYOUT_IDS } from "../registry";
import { serveDisk } from "../test/serve-disk";
import { getFontUrl } from "./font-loader";
import { getFontFileUrl, loadFontPack, pickFontVariant, type FontPackManifest } from "./font-packs";
import { getFontVariant, listFontVariants } from "./static/font-defaults";
import type { PackManifest } from "./packs";
import type { Page } from "./types";

// Only the packs a layout still references: the QCF page packs are no longer
// mapped by the generated static data, so they are not fetchable.
const packIds = ["hafs-text", "warsh-text", "ayah-quran-2"];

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

/** Every codepoint the given text packs use, which is what a face must draw. */
function unionCodepoints(packIds: string[]): Set<string> {
  const codepoints = new Set<string>();
  for (const packId of packIds) {
    for (const character of textCodepoints(packId)) codepoints.add(character);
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

it("resolves the family of every face a layout can select", () => {
  expect(getFontVariant("hafs-text")).toEqual({
    id: "kfgqpc-hafs-v30",
    family: "KFGQPC Hafs V3",
    label: "KFGQPC Hafs V3.0",
  });
  expect(getFontVariant("hafs-text", "scheherazade-new")).toEqual({
    id: "scheherazade-new",
    family: "Scheherazade New",
    label: "Scheherazade New",
  });
  expect(getFontVariant("hafs-text", "missing-face").id).toBe("kfgqpc-hafs-v30");
  // The requested face wins, then the layout fallback, then the pack default.
  expect(getFontVariant("hafs-text", "amiri", "scheherazade-new").id).toBe("amiri");
  expect(getFontVariant("hafs-text", "missing-face", "scheherazade-new").family).toBe(
    "Scheherazade New",
  );
  expect(listFontVariants("hafs-text").map(({ id }) => id)).toEqual([
    "kfgqpc-hafs-v30",
    "amiri",
    "scheherazade-new",
    "noto-naskh-arabic",
  ]);
});

it("loads the requested face, then the layout's face", async () => {
  vi.resetModules();
  const requested: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: URL | string) => {
      requested.push(String(input));
      return new Response(new Uint8Array(4), { status: 200 });
    }),
  );
  vi.stubGlobal(
    "FontFace",
    class {
      constructor(
        public family: string,
        public source: unknown,
      ) {}
      load() {
        return Promise.resolve(this);
      }
    },
  );

  const { loadFont } = await import("./font-loader");

  await loadFont("hafs-tanzil-unicode", 2, "amiri");
  expect(requested[0]).toMatch(/Amiri-Regular\.ttf$/);

  // An unknown id must fall back to the layout's face (Scheherazade), not to
  // the pack default (KFGQPC).
  await loadFont("hafs-tanzil-unicode", 3, "missing-face");
  expect(requested.some((url) => /ScheherazadeNew-Regular\.ttf$/.test(url))).toBe(true);
  expect(requested.every((url) => !/KFGQPC-Hafs-V30\.ttf$/.test(url))).toBe(true);
});

it("names a selectable face for every layout that overrides the default", () => {
  for (const layout of LAYOUT_IDS) {
    const ref = getLayout(layout)!.fonts.text;
    if (!ref.variant) continue;
    const manifest = loadManifestSync(ref.id);
    if (manifest.strategy !== "single") throw new Error(`${ref.id} has no variants`);
    const variant = manifest.variants.find(({ id }) => id === ref.variant);
    expect(variant, `${layout}/${ref.variant}`).toBeDefined();
    expect(variant!.selectable, `${layout}/${ref.variant}`).toBe(true);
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

it("resolves the printed face from the pack, not from a page", () => {
  // Single-face layouts do not resolve per page: the one file serves every page.
  expect(getFontFileUrl("hafs-text", "kfgqpc-hafs-v30")).toMatch(/KFGQPC-Hafs-V30/);
  expect(() => getFontUrl("hafs-tanzil-unicode", 1)).toThrow("Font not found");
});

it("loads the manifest for the requested pack version", async () => {
  const ref = { id: "hafs-text", version: "1.0.0" };
  const manifest = loadManifestSync(ref.id);
  serveDisk();
  await expect(loadFontPack(ref)).resolves.toEqual(manifest);
  await expect(loadFontPack({ ...ref, version: "2.0.0" })).resolves.toBeNull();
  await expect(loadFontPack({ id: "missing", version: "1.0.0" })).resolves.toBeNull();
  expect(globalThis.fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/packs\/fonts\/hafs-text\/manifest\.json$/),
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
  expect(() => getFontFileUrl("hafs-text", 605)).toThrow("Font not found: hafs-text/605");
});

it("picks the default variant when the requested id is absent", () => {
  const manifest = loadManifestSync("hafs-text");
  expect(pickFontVariant(manifest).id).toBe("kfgqpc-hafs-v30");
  expect(pickFontVariant(manifest, "missing").id).toBe("kfgqpc-hafs-v30");
});

// Reads every word of both Hafs packs to build the union; on a cold disk that
// exceeds the 5 s default, so pin the same budget the other pack tests use.
it("ships exactly the four faces, in order, all complete", { timeout: 30_000 }, () => {
  // hafs-text draws two text packs, so its faces are measured against
  // the union: covering only the pack of the last layout that named it would
  // hide the marks the other one needs.
  const required = unionCodepoints(["hafs-madani-print-604", "hafs-tanzil-604"]);
  const variants = singleVariants("hafs-text");
  expect(variants.map(({ id }) => id)).toEqual([
    "kfgqpc-hafs-v30",
    "amiri",
    "scheherazade-new",
    "noto-naskh-arabic",
  ]);
  for (const { id, coverage, selectable } of variants) {
    // A face ships only at 100% coverage. `selectable` is pinned by value, not
    // by `!== false`, so a builder that stopped writing the flag would fail
    // here instead of silently reading as selectable.
    expect(coverage!.required, id).toBe(required.size);
    expect(coverage!.present, id).toBe(required.size);
    expect(coverage!.missing, id).toEqual([]);
    expect(selectable, id).toBe(true);
  }
});

it("records the missing marks of every rejected face", () => {
  // The rejected faces are gone from the pack, so the evidence lives here:
  // DigitalKhatt missed five codepoints of this text, and Amiri Quran misses
  // the QPC tanween mark U+065E.
  const ids = singleVariants("hafs-text").map(({ id }) => id);
  expect(ids).not.toContain("digitalkhatt-madina");
  expect(ids).not.toContain("amiri-quran");
});

it("falls back to the default for an unknown variant", () => {
  const manifest = loadManifestSync("hafs-text");
  expect(pickFontVariant(manifest, "does-not-exist").id).toBe("kfgqpc-hafs-v30");
  expect(pickFontVariant(manifest, "scheherazade-new").id).toBe("scheherazade-new");
});

it("never selects an unselectable variant", () => {
  const manifest = loadManifestSync("hafs-text");
  if (manifest.strategy !== "single") throw new Error(`${manifest.pack} is not single-face`);
  const broken = {
    ...manifest,
    variants: manifest.variants.map((v) => ({ ...v, selectable: false })),
  };
  expect(pickFontVariant(broken, "scheherazade-new").id).toBe("kfgqpc-hafs-v30");
});

it("warns once per pack and requested variant on fallback", () => {
  const text = loadManifestSync("hafs-text");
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
