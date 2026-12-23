import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Copies the library's bundled compressed text packs into a playground's
 * public/ directory so the built site serves them at /data/packs/text. Vite
 * hashes the package's `new URL(..., import.meta.url)` manifest paths, so the
 * playgrounds call setDataBaseUrl instead.
 */
const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, "../dist/data/packs/text");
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
  console.log(`[playground] compressed text packs (all 9 layouts) -> ${dest}`);
}
