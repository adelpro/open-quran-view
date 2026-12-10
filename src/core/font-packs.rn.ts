import type { PackRef } from "../registry/types";
import { staticData } from "./static/data.rn";
import type { FontPackManifest } from "./font-packs.shared";

export { pickFontVariant, type FontPackManifest, type FontVariant } from "./font-packs.shared";

const manifests: Record<string, (() => FontPackManifest) | undefined> = staticData.fontPacks;

export async function loadFontPack(ref: PackRef): Promise<FontPackManifest | null> {
  if (!Object.prototype.hasOwnProperty.call(manifests, ref.id)) return null;
  const manifest = manifests[ref.id]?.();
  return manifest?.pack === ref.id && manifest.version === ref.version && manifest.format === 1
    ? manifest
    : null;
}
