import { readFileSync, statSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { PackManifest } from "../src/core/packs";
import type { Page } from "../src/core/types";

const TEXT_PACKS = fileURLToPath(new URL("../src/data/packs/text/", import.meta.url));

export function assertTextPackPageFiles(packId: string, pageCount: number): void {
  for (let page = 1; page <= pageCount; page++) {
    const file = `pages/${String(page).padStart(3, "0")}.json`;
    if (!statSync(join(TEXT_PACKS, packId, file), { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`${packId}: missing text page ${page} (${file})`);
    }
  }
}

export function readTextPackManifest(packId: string): PackManifest {
  return JSON.parse(
    readFileSync(join(TEXT_PACKS, packId, "manifest.json"), "utf8"),
  ) as PackManifest;
}

export function readTextPackPages(packId: string): Page[] {
  const dir = join(TEXT_PACKS, packId);
  const manifest = readTextPackManifest(packId);
  return manifest.pages.map(({ path }) =>
    JSON.parse(readFileSync(join(dir, path), "utf8")) as Page,
  );
}
