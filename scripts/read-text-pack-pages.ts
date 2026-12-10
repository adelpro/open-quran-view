import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { PackManifest } from "../src/core/packs";
import type { Page } from "../src/core/types";

const TEXT_PACKS = fileURLToPath(new URL("../src/data/packs/text/", import.meta.url));

export function readTextPackPages(packId: string): Page[] {
  const dir = join(TEXT_PACKS, packId);
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as PackManifest;
  return manifest.pages.map(({ path }) =>
    JSON.parse(readFileSync(join(dir, path), "utf8")) as Page,
  );
}
