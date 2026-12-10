import type { PackRef } from "../registry/types";
import { fetchJson } from "./packs";
import { staticData } from "./static/data";
import type { FontPackManifest } from "./font-packs.shared";

export { getFontPackBaseUrl } from "./static/data";
export { pickFontVariant, type FontPackManifest, type FontVariant } from "./font-packs.shared";

const manifestUrls: Record<string, string | undefined> = staticData.fontPackManifests;
const cache = new Map<string, Promise<FontPackManifest | null>>();

export async function loadFontPack(ref: PackRef): Promise<FontPackManifest | null> {
  const url = manifestUrls[ref.id];
  if (typeof url !== "string") return null;

  let pending = cache.get(url);
  if (!pending) {
    pending = fetchJson<FontPackManifest>(url).catch((error) => {
      cache.delete(url);
      throw error;
    });
    cache.set(url, pending);
  }
  const manifest = await pending;
  return manifest?.pack === ref.id && manifest.version === ref.version && manifest.format === 1
    ? manifest
    : null;
}
