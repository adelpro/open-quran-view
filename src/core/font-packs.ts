import type { PackRef } from "../registry/types";
import { fetchJson, getDataBaseUrl } from "./packs";
import { staticData } from "./static/data";
import { staticFonts } from "./static/fonts";
import type { FontPackManifest } from "./font-packs.shared";

export { pickFontVariant, type FontPackManifest, type FontVariant } from "./font-packs.shared";

const manifestUrls: Record<string, string | undefined> = staticData.fontPackManifests;
const fontUrls: Record<string, Record<string | number, string | undefined> | undefined> = staticFonts;
const cache = new Map<string, Promise<FontPackManifest | null>>();

/** Resolves the emitted URL for a page number or variant ID. */
export function getFontFileUrl(packId: string, key: string | number): string {
  const url = fontUrls[packId]?.[key];
  if (typeof url !== "string") throw new Error(`Font not found: ${packId}/${key}`);
  return url;
}

/**
 * Manifest URL: the bundled one when the pack ships, otherwise the CDN root
 * from setDataBaseUrl(). Opt-in riwayat keep their fonts beside their text.
 */
function manifestUrl(packId: string): string | undefined {
  const bundled = manifestUrls[packId];
  if (typeof bundled === "string") return bundled;
  const base = getDataBaseUrl();
  return base ? `${base}${packId}/manifest.json` : undefined;
}

export async function loadFontPack(ref: PackRef): Promise<FontPackManifest | null> {
  const url = manifestUrl(ref.id);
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
