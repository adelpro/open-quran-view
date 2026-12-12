import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { fileURLToPath, pathToFileURL } from "url";
import type { PackManifest } from "../src/core/packs";
import { isBundledFontPack, isBundledTextPack } from "../src/registry/bundled";

function checkManifest(path: string): void {
  const manifest = JSON.parse(readFileSync(path, "utf8")) as Partial<PackManifest> | null;
  if (manifest?.public !== true) {
    throw new Error(`${path}: public must be true`);
  }
  if (!Array.isArray(manifest.sources) || manifest.sources.length === 0) {
    throw new Error(`${path}: sources must be a non-empty list`);
  }
  for (const [index, source] of manifest.sources.entries()) {
    if (typeof source?.url !== "string" || !source.url.trim()) {
      throw new Error(`${path}: sources[${index}].url must be declared`);
    }
    if (typeof source.license !== "string" || !source.license.trim()) {
      throw new Error(`${path}: sources[${index}].license must be declared`);
    }
  }
}

/** Whether a pack of this kind is allowed inside the published tree. */
function isBundled(kind: string, id: string): boolean {
  if (kind === "text") return isBundledTextPack(id);
  if (kind === "fonts") return isBundledFontPack(id);
  return true;
}

/** Checks the pack files in the distribution that npm will publish. */
export function checkPublishGate(packsDir: string): number {
  let count = 0;
  for (const kind of readdirSync(packsDir, { withFileTypes: true })) {
    if (!kind.isDirectory()) continue;
    const kindDir = join(packsDir, kind.name);
    for (const pack of readdirSync(kindDir, { withFileTypes: true })) {
      if (!pack.isDirectory()) continue;
      if (!isBundled(kind.name, pack.name)) {
        throw new Error(
          `${join(kindDir, pack.name)}: ${pack.name} is not a bundled ${kind.name} pack. ` +
            "Mark its layout bundled: false and serve it from the CDN, or keep it out of dist.",
        );
      }
      checkManifest(join(kindDir, pack.name, "manifest.json"));
      count++;
    }
  }
  if (count === 0) throw new Error(`No packs found in ${packsDir}; build the package first`);
  return count;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const packsDir = fileURLToPath(new URL("../dist/data/packs/", import.meta.url));
    console.log(`Publish gate passed for ${checkPublishGate(packsDir)} packs.`);
  } catch (error) {
    console.error(`Publish gate failed: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  }
}
