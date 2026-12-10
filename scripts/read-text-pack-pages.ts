import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { PackManifest } from "../src/core/packs";
import type { Page } from "../src/core/types";

const TEXT_PACKS = fileURLToPath(new URL("../src/data/packs/text/", import.meta.url));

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
