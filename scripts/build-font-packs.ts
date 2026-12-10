import { createHash } from "crypto";
import { readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import { pickFontVariant, type FontPackManifest } from "../src/core/font-packs.shared";
import { listLayouts } from "../src/registry/layouts";
import type { FontRef } from "../src/registry/types";
import { FONT_SOURCES } from "./font-sources";
import { FONT_PACKS_DIR } from "./read-font-pack-manifests";
import { readTextPackManifest } from "./read-text-pack-pages";

function fileInfo(pack: string, file: string) {
  const bytes = readFileSync(join(FONT_PACKS_DIR, pack, file));
  return { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length };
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
  const files = (["web", "rn"] as const).flatMap((platform) =>
    Array.from({ length: pages }, (_, index) => {
      const page = index + 1;
      const file = source.files[platform](page);
      return { page, platform, file, ...fileInfo(pack, file) };
    }),
  );
  return { ...base, strategy: source.strategy, files };
}

const manifests = new Map<string, FontPackManifest>();
for (const layout of listLayouts()) {
  const { text, ayah } = layout.fonts;
  const pages = readTextPackManifest(layout.text.id).totals.pages;
  manifests.set(text.id, buildManifest(text, "text", pages));
  if (ayah) manifests.set(ayah.id, buildManifest({ ...ayah, strategy: "single" }, "ayah", pages));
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
