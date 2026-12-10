import { existsSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { pickFontVariant, type FontPackManifest } from "../src/core/font-packs.shared";
import { listLayouts } from "../src/registry/layouts";
import type { FontRef } from "../src/registry/types";
import { fontReceipt, fontSha256, readFontSource } from "./font-provenance";
import { FONT_SOURCES } from "./font-sources";
import { FONT_PACKS_DIR, readFontPackManifest } from "./read-font-pack-manifests";
import { assertTextPackPageFiles, readTextPackManifest } from "./read-text-pack-pages";
import { assertTextPackTotals, EXPECTED } from "./text-pack-totals";

function fileInfo(pack: string, file: string) {
  const bytes = readFileSync(join(FONT_PACKS_DIR, pack, file));
  return { sha256: fontSha256(bytes), bytes: bytes.length };
}

function buildManifest(ref: FontRef, role: "text" | "ayah", pages: number): FontPackManifest {
  const pack = ref.id;
  const source = FONT_SOURCES[pack];
  if (!source) throw new Error(`No source entry for font pack ${pack}`);
  if (source.strategy !== ref.strategy || (source.strategy === "single" && source.role !== role)) {
    throw new Error(`Font pack ${pack} does not match its registry descriptor`);
  }
  const base = { pack, version: ref.version, format: 1 as const, public: true, sources: source.sources };
  if (source.strategy === "single") {
    const manifest = {
      ...base,
      strategy: source.strategy,
      role: source.role,
      default: source.default,
      variants: source.variants.map((variant) => ({ ...variant, ...fileInfo(pack, variant.file) })),
    };
    pickFontVariant(manifest);
    return manifest;
  }
  const previous = existsSync(join(FONT_PACKS_DIR, pack, "manifest.json"))
    ? readFontPackManifest(pack)
    : undefined;
  const priorFiles = new Map(
    previous?.strategy === "per-page" ? previous.files.map((file) => [file.file, file]) : [],
  );
  const files = (["web", "rn"] as const).flatMap((platform) =>
    Array.from({ length: pages }, (_, index) => {
      const page = index + 1;
      const file = source.files[platform](page);
      const info = fileInfo(pack, file);
      const origin = readFontSource(fontReceipt(pack, file), info.sha256, priorFiles.get(file));
      return { page, platform, file, ...info, source: origin };
    }),
  );
  return { ...base, strategy: source.strategy, files };
}

const manifests = new Map<string, FontPackManifest>();
const layouts = listLayouts().map((layout) => {
  const expected = EXPECTED[layout.text.id];
  if (!expected) throw new Error(`No expected text pack totals for ${layout.text.id}`);
  assertTextPackTotals(layout.text.id, readTextPackManifest(layout.text.id).totals);
  assertTextPackPageFiles(layout.text.id, expected.pages);
  return { ...layout, pages: expected.pages };
});

for (const layout of layouts) {
  const { text, ayah } = layout.fonts;
  manifests.set(text.id, buildManifest(text, "text", layout.pages));
  if (ayah) manifests.set(ayah.id, buildManifest({ ...ayah, strategy: "single" }, "ayah", layout.pages));
}

for (const dir of readdirSync(FONT_PACKS_DIR, { withFileTypes: true })) {
  if (dir.isDirectory() && !FONT_SOURCES[dir.name]) {
    throw new Error(`No source entry for font pack ${dir.name}`);
  }
}

for (const [pack, manifest] of manifests) {
  writeFileSync(join(FONT_PACKS_DIR, pack, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Generated font pack ${pack}`);
}
