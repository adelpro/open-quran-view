import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Copies the library's text packs into a playground's public/ directory so the
 * built site serves them at /data/packs/text. Vite hashes the package's
 * `new URL(..., import.meta.url)` manifest paths, which leaves the page chunks
 * unreachable; the playgrounds call setDataBaseUrl instead.
 */
const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, "../dist/data/packs/text");

// Opt-in riwayat are not in dist; the playground copies them from the source
// tree so the select can render them. Font packs land beside the text packs
// because the loader resolves both from one base URL.
const EXTERNAL_TEXT = [
  "qalun-v30-604",
  "duri-v20-604",
  "susi-v30-604",
  "shubah-v30-604",
  "bazzi-v30-604",
];
const EXTERNAL_FONTS = [
  "qalun-text",
  "duri-text",
  "susi-text",
  "shubah-text",
  "bazzi-text",
];
const targets = process.argv.slice(2);

if (!targets.length) targets.push(".");
if (!existsSync(source)) {
  console.error("Missing dist/data/packs/text. Run `yarn build` at the repo root first.");
  process.exit(1);
}

for (const target of targets) {
  const dest = resolve(process.cwd(), target, "public/data/packs/text");
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(source, dest, { recursive: true });
  for (const pack of EXTERNAL_TEXT) {
    cpSync(
      resolve(here, "../src/data/packs/text", pack),
      resolve(dest, pack),
      { recursive: true },
    );
  }
  for (const pack of EXTERNAL_FONTS) {
    cpSync(
      resolve(here, "../src/data/packs/fonts", pack),
      resolve(dest, pack),
      { recursive: true },
    );
  }
  console.log(`[playground] text packs (incl. opt-in riwayat) -> ${dest}`);
}
