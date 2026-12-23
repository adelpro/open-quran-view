import { defineConfig } from "tsup";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "fs";
import { join } from "path";
import { bundledFontPackIds, bundledTextPackIds } from "./src/registry/bundled";
import { buildCanonicalFontMap } from "./scripts/font-dedup";
import { readFontPackManifests } from "./scripts/read-font-pack-manifests";

const SHARED_SRC = "src/data/shared";
const SHARED_DIST = "dist/data/shared";
const PACKS_SRC = "src/data/packs";
const PACKS_DIST = "dist/data/packs";
const METADATA_SRC = "src/data/metadata";
const METADATA_DIST = "dist/data/metadata";
const STATIC_SRC = "src/core/static";
const STATIC_DIST = "dist/core/static";
const ASSETS_SRC = "src/data/assets";
const ASSETS_DIST = "dist/data/assets";
const VIEW_REACT_SRC = "src/view/react";
const VIEW_REACT_DIST = "dist/view/react";
const GLYPH_PATHS_SRC = "src/data/glyph-paths";
const GLYPH_PATHS_DIST = "dist/data/glyph-paths";

// RN-only: copy the .rn.ts static modules to dist/view/rn/static/ so
// that the `import { staticData } from "./static/data.rn"` line in
// dist/view/rn/index.js (which we externalized via tsup's external
// regex) resolves to a real file at runtime in Metro. Metro handles
// .ts files via babel, and the playground's metro.config.js has
// `sourceExts: ["rn.ts", ...]` so the .rn.ts files are picked up.
//
// The generator emits `() => require("../../data/...")` paths, which
// resolve correctly from src/core/static/ (going up two levels to
// src/data/) but NOT from dist/view/rn/static/ (where "../../"
// lands at dist/view/data/, not dist/data/). We rewrite the path
// prefix to "../../../data/" in the copied file so it resolves from
// the deeper dist tree. The source files stay as-is.
function copyRnStaticModules() {
  const dst = join("dist/view/rn/static");
  mkdirSync(dst, { recursive: true });
  for (const name of ["data.rn.ts", "fonts.rn.ts"]) {
    const src = join(STATIC_SRC, name);
    if (existsSync(src)) {
      const original = readFileSync(src, "utf-8");
      const rewritten = original
        .split('"../../data/')
        .join('"../../../data/');
      writeFileSync(join(dst, name), rewritten, "utf-8");
    }
  }
}

function copySharedData() {
  if (existsSync(SHARED_SRC)) {
    mkdirSync(SHARED_DIST, { recursive: true });
    copyDir(SHARED_SRC, SHARED_DIST);
  }
}

/**
 * Copies bundled text packs in compressed form (`manifest.json`, `pack.zip`,
 * `bismillah.json`) instead of loose per-page JSON chunks, and copies bundled
 * font packs with duplicate OFL TTFs omitted (keeping one canonical copy).
 */
function copyTextPacks(ids: readonly string[]) {
  const src = join(PACKS_SRC, "text");
  const dst = join(PACKS_DIST, "text");
  for (const id of ids) {
    const from = join(src, id);
    if (!existsSync(from)) continue;
    const to = join(dst, id);
    mkdirSync(to, { recursive: true });
    for (const file of ["manifest.json", "pack.zip", "bismillah.json"]) {
      const srcFile = join(from, file);
      if (existsSync(srcFile)) {
        copyFileSync(srcFile, join(to, file));
      }
    }
  }
}

function copyFontPacks(ids: readonly string[]) {
  const src = join(PACKS_SRC, "fonts");
  const dst = join(PACKS_DIST, "fonts");
  const idSet = new Set(ids);
  const manifests = readFontPackManifests().filter(({ pack }) => idSet.has(pack));
  const canonical = buildCanonicalFontMap(manifests);

  for (const id of ids) {
    const from = join(src, id);
    if (!existsSync(from)) continue;
    const to = join(dst, id);
    mkdirSync(to, { recursive: true });
    const entries = readdirSync(from, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = join(from, entry.name);
      const destPath = join(to, entry.name);
      if (entry.isDirectory()) {
        copyDir(srcPath, destPath);
      } else {
        // Skip duplicate TTF/OTF/WOFF2 files whose canonical copy lives in another pack.
        const owner = canonical.get(`${id}/${entry.name}`);
        if (owner && owner.pack !== id) continue;
        copyFileSync(srcPath, destPath);
      }
    }
  }
}

function copyData() {
  if (existsSync(PACKS_SRC)) {
    copyTextPacks(bundledTextPackIds());
    copyFontPacks(bundledFontPackIds());
  }
  if (existsSync(METADATA_SRC)) {
    mkdirSync(METADATA_DIST, { recursive: true });
    copyDir(METADATA_SRC, METADATA_DIST);
  }
}

function copyStatic() {
  if (existsSync(STATIC_SRC)) {
    mkdirSync(STATIC_DIST, { recursive: true });
    copyDir(STATIC_SRC, STATIC_DIST);
  }
}

function copyAssets() {
  if (existsSync(ASSETS_SRC)) {
    mkdirSync(ASSETS_DIST, { recursive: true });
    copyDir(ASSETS_SRC, ASSETS_DIST);
  }
}

function copyGlyphPaths() {
  if (existsSync(GLYPH_PATHS_SRC)) {
    mkdirSync(GLYPH_PATHS_DIST, { recursive: true });
    copyDir(GLYPH_PATHS_SRC, GLYPH_PATHS_DIST);
  }
}

function copyViewReactAssets() {
  if (existsSync(VIEW_REACT_SRC)) {
    mkdirSync(VIEW_REACT_DIST, { recursive: true });
    const entries = readdirSync(VIEW_REACT_SRC, { withFileTypes: true });
    for (const entry of entries) {
      if (
        entry.isFile() &&
        (entry.name.endsWith(".svg") ||
          entry.name.endsWith(".png") ||
          entry.name.endsWith(".jpg"))
      ) {
        const srcPath = join(VIEW_REACT_SRC, entry.name);
        const destPath = join(VIEW_REACT_DIST, entry.name);
        copyFileSync(srcPath, destPath);
      }
    }
  }
}

function copyDir(src: string, dest: string) {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }
  const entries = readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

export default defineConfig({
  entry: {
    "core/index": "src/core/index.ts",
    "view/index": "src/view/react/index.tsx",
    "view/react/index": "src/view/react/index.tsx",
    "view/web/index": "src/view/web/index.ts",
    "view/rn/index": "src/view/rn/index.tsx",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  splitting: false,
  // `noExternal` is set to `[]` (default) so every import is bundled.
  // The view/rn tree uses `() => require(...)` thunks in the static
  // *.rn.ts modules; those thunks reference TTF / OTF / JSON files
  // (large binaries). Bundling them into dist/view/rn/index.js bloats
  // the published package from KBs to 70+ MB. We tell esbuild to
  // treat those extensions as `empty` (i.e. don't load them at all
  // — the require() call is left for Metro to resolve at runtime in
  // the consumer's app). The actual assets are still copied to
  // dist/data/ by copyData and copySharedData in onSuccess.
  loader: {
    ".ttf": "empty",
    ".otf": "empty",
    ".woff2": "empty",
    ".zip": "empty",
  },
  external: [
    "react",
    "react-native",
    "expo-asset",
    "expo-file-system",
    "expo-font",
    "@react-native/assets-registry",
    // The static *.rn.ts files use `() => require(...)` to lazy-load
    // TTF / OTF / JSON assets. Those calls are resolved by Metro in the
    // consumer's app at runtime; tsup must NOT follow them, otherwise
    // the whole fonts.rn.ts (with 1208 .ttf require() calls) and
    // data.rn.ts (with one require() call per text chunk) gets inlined
    // into dist/view/rn/index.js, bloating it from KBs to 70+ MB.
    /static\/(fonts|data)\.rn/,
  ],
  onSuccess: async () => {
    copySharedData();
    copyData();
    copyAssets();
    copyStatic();
    copyRnStaticModules();
    copyViewReactAssets();
    copyGlyphPaths();
    console.log("✓ Data and fonts copied to dist successfully");
  },
});
