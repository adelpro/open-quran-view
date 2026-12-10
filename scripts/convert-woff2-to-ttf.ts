// Local WOFF2 → TTF conversion. Faster than downloading TTF from the
// Quran Foundation API (the API is heavily rate-limited; the local WOFF2
// assets are already on disk).
//
// Input:  src/data/packs/fonts/hafs-qcf-v{2,4}-pages/web/p{N}.woff2
// Output: src/data/packs/fonts/hafs-qcf-v{2,4}-pages/rn/p{N}.ttf
//
// Skips files that already exist on disk (resume-friendly). Uses
// wawoff2's WebAssembly-based decompressor.

import { existsSync, statSync, writeFileSync, mkdirSync, readdirSync } from "fs";
import { join } from "path";
import path from "path";
import wawoff2 from "wawoff2";
import { fontReceipt, fontSha256, readFontSource, recordFontSource } from "./font-provenance";
import { QCF_FONT_SOURCES } from "./font-sources";
import { FONT_PACKS_DIR, readFontPackManifest } from "./read-font-pack-manifests";

const PARALLELISM = 8;

type Pack = keyof typeof QCF_FONT_SOURCES;
type Pair = {
  src: string;
  dst: string;
  srcReceipt: string;
  dstReceipt: string;
  previous?: { sha256: string; source: string };
};

function listPairs(pack: Pack): Pair[] {
  const srcDir = join(FONT_PACKS_DIR, pack, "web");
  if (!existsSync(srcDir)) {
    throw new Error(`Source directory missing: ${srcDir}`);
  }
  const dstDir = join(FONT_PACKS_DIR, pack, "rn");
  mkdirSync(dstDir, { recursive: true });

  const previous = existsSync(join(FONT_PACKS_DIR, pack, "manifest.json"))
    ? readFontPackManifest(pack)
    : undefined;
  const webFiles = new Map(
    previous?.strategy === "per-page"
      ? previous.files.filter((file) => file.platform === "web").map((file) => [file.page, file])
      : [],
  );
  const source = QCF_FONT_SOURCES[pack];

  return readdirSync(srcDir)
    .filter((name) => /^p\d+\.woff2$/i.test(name))
    .map((name) => {
      const page = Number(name.slice(1, -6));
      const file = source.files.rn(page);
      return {
        src: join(srcDir, name),
        dst: join(FONT_PACKS_DIR, pack, file),
        srcReceipt: fontReceipt(pack, `web/${name}`),
        dstReceipt: fontReceipt(pack, file),
        previous: webFiles.get(page),
      };
    })
    .sort((a, b) => a.dst.localeCompare(b.dst));
}

async function convertOne(pair: Pair): Promise<"ok" | "skipped" | "fail"> {
  if (existsSync(pair.dst) && statSync(pair.dst).size > 0) return "skipped";
  try {
    const woff2 = await import("node:fs/promises").then((m) => m.readFile(pair.src));
    const source = readFontSource(pair.srcReceipt, fontSha256(woff2), pair.previous);
    const ttf = Buffer.from(await wawoff2.decompress(woff2));
    recordFontSource(pair.dstReceipt, ttf, `converted from ${source} (wawoff2)`);
    writeFileSync(pair.dst, ttf);
    return "ok";
  } catch (err) {
    console.error(`  ❌ ${path.basename(pair.src)}: ${(err as Error).message}`);
    return "fail";
  }
}

async function convertLayout(pack: Pack): Promise<void> {
  const pairs = listPairs(pack);
  const total = pairs.length;
  let ok = 0;
  let skipped = 0;
  let fail = 0;
  let nextIdx = 0;
  let lastReported = 0;

  async function worker(): Promise<void> {
    while (true) {
      const idx = nextIdx++;
      if (idx >= pairs.length) return;
      const result = await convertOne(pairs[idx]);
      if (result === "ok") ok++;
      else if (result === "skipped") skipped++;
      else fail++;

      const done = ok + fail;
      if (done - lastReported >= 16 || idx === pairs.length - 1) {
        lastReported = done;
        process.stdout.write(
          `\r  Converting ${pack}: ${done}/${total - skipped} (${ok} new, ${skipped} cached, ${fail} failed)`,
        );
      }
    }
  }

  const workers = Array.from({ length: PARALLELISM }, () => worker());
  await Promise.all(workers);

  console.log(
    `\n  ✅ ${pack}: ${ok} new, ${skipped} cached, ${fail} failed`,
  );
}

async function main() {
  console.log("🚀 Converting WOFF2 → TTF locally using wawoff2...\n");
  try {
    await convertLayout("hafs-qcf-v2-pages");
    console.log();
    await convertLayout("hafs-qcf-v4-pages");
    console.log("\n✨ WOFF2 → TTF conversion complete!");
  } catch (err) {
    console.error("\n❌ Error:", err);
    process.exit(1);
  }
}

main();
