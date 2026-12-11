import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { FontPackManifest } from "../src/core/font-packs.shared";

export const FONT_PACKS_DIR = fileURLToPath(new URL("../src/data/packs/fonts/", import.meta.url));

export function readFontPackManifest(packId: string): FontPackManifest {
  return JSON.parse(readFileSync(join(FONT_PACKS_DIR, packId, "manifest.json"), "utf8"));
}

export function readFontPackManifests(): FontPackManifest[] {
  return readdirSync(FONT_PACKS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map(readFontPackManifest);
}
