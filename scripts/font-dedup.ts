import type { FontPackManifest } from "../src/core/font-packs.shared";

export type CanonicalFontFile = {
  pack: string;
  file: string;
};

/**
 * Deduplicates identical font files across bundled font packs by SHA-256.
 *
 * Shared OFL faces (Noto Naskh Arabic, Scheherazade New, Amiri) appear in
 * several riwaya manifests for per-edition coverage validation, but shipping
 * seven copies of the same TTF wastes ~4.5 MB. Every pack with a matching hash
 * points at the single canonical copy (preferring `hafs-text` so the shared
 * OFL files resolve from one predictable directory in both `src/` and `dist/`).
 */
export function buildCanonicalFontMap(
  manifests: readonly FontPackManifest[],
): Map<string, CanonicalFontFile> {
  const ordered = [...manifests].sort((a, b) => {
    if (a.pack === "hafs-text") return -1;
    if (b.pack === "hafs-text") return 1;
    return a.pack.localeCompare(b.pack);
  });

  const byHash = new Map<string, CanonicalFontFile>();
  const resolved = new Map<string, CanonicalFontFile>();

  for (const manifest of ordered) {
    const entries =
      manifest.strategy === "single"
        ? manifest.variants.map(({ file, sha256 }) => ({ file, sha256 }))
        : manifest.files.map(({ file, sha256 }) => ({ file, sha256 }));

    for (const { file, sha256 } of entries) {
      const key = `${manifest.pack}/${file}`;
      let canonical = byHash.get(sha256);
      if (!canonical) {
        canonical = { pack: manifest.pack, file };
        byHash.set(sha256, canonical);
      }
      resolved.set(key, canonical);
    }
  }

  return resolved;
}
