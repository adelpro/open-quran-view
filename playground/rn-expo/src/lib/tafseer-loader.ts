import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import type { TafseerMap } from "./tafseer";

let pending: Promise<TafseerMap> | null = null;

/**
 * Reads the bundled tafsir dataset once and keeps the parsed map in memory.
 * The file is an asset (not a JS module) so 13.7 MB never enters the bundle;
 * the first tap pays one download+parse and every later tap is a lookup.
 */
export function loadTafseer(): Promise<TafseerMap> {
  if (pending) return pending;

  pending = (async () => {
    const asset = Asset.fromModule(
      require("../../assets/tafseers/quran-words.tafseer"),
    );
    if (!asset.localUri) await asset.downloadAsync();
    const text = await new File(asset.localUri ?? asset.uri).text();
    return JSON.parse(text) as TafseerMap;
  })().catch((error: unknown) => {
    // A failed read must not poison the session: the next tap retries.
    pending = null;
    throw error;
  });

  return pending;
}
