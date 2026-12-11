import { createHash } from "crypto";
import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

/**
 * Vendors the mushaf ornaments this library draws from quran-ws/quran-assets.
 *
 * Only the printed-colour SVG variant is copied, because the renderer shows
 * the ornaments as printed. The repository is pinned by commit so a rebuild
 * is reproducible: the SVGs are tracings of King Fahd Complex pages, and a
 * silent upstream change would change what ships.
 *
 * The generated sources.json records the upstream path, commit, licence and
 * sha256 for every file. THIRD-PARTY-NOTICES.md quotes the licence.
 */
const REPO = "quran-ws/quran-assets";
const COMMIT = "078b087f927d210bf3ad6e588e73d2e388358123"; // 2026-09-12
const BASE = `https://raw.githubusercontent.com/${REPO}/${COMMIT}`;

// Every printed mushaf quran-assets ships a marker + header pair for, so a
// consumer can pick any of the eight decorations.
const STYLES = [
  "mushaf-douri",
  "mushaf-hafs-adi",
  "mushaf-hafs-madinah-kabir",
  "mushaf-hafs-madinah-mumtaza",
  "mushaf-qalon",
  "mushaf-shubah",
  "mushaf-sousi",
  "mushaf-warsh",
] as const;

const FILES = [
  { asset: "ayah-markers", name: "ayah-marker.svg" },
  { asset: "surah-headers", name: "surah-header.svg" },
] as const;

const OUTPUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "assets",
  "quran-assets",
);

type SourceRecord = {
  asset: string;
  style: string;
  file: string;
  upstream: string;
  commit: string;
  sha256: string;
  bytes: number;
};

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  const records: SourceRecord[] = [];

  for (const style of STYLES) {
    mkdirSync(join(OUTPUT, style), { recursive: true });
    for (const { asset, name } of FILES) {
      const upstream = `${BASE}/assets/${asset}/${style}/color.svg`;
      const buffer = await download(upstream);
      writeFileSync(join(OUTPUT, style, name), buffer);
      records.push({
        asset,
        style,
        file: `${style}/${name}`,
        upstream,
        commit: COMMIT,
        sha256: createHash("sha256").update(buffer).digest("hex"),
        bytes: buffer.byteLength,
      });
      console.log(`  ${style}/${name}  ${buffer.byteLength} bytes`);
    }
  }

  writeFileSync(
    join(OUTPUT, "sources.json"),
    JSON.stringify(
      {
        repository: REPO,
        commit: COMMIT,
        license: {
          id: "LicenseRef-KFGQPC",
          status: "confirmed",
          terms:
            "Scan-derived tracings of King Fahd Complex mushaf pages. Reuse and republication permitted; printing is not.",
          url: "https://github.com/quran-ws/docs/blob/main/content/en/licensing.md",
        },
        files: records,
      },
      null,
      2,
    ) + "\n",
    "utf-8",
  );
  console.log(`\nSaved ${records.length} files to ${OUTPUT}`);
}

main().catch((error) => {
  console.error("Failed to vendor quran-assets:", error);
  process.exit(1);
});
