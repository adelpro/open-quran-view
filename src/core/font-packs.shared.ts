import type { PackSource } from "./packs";

export type FontVariant = {
  id: string;
  label: string;
  family: string;
  file: string;
  format: "otf" | "ttf" | "woff2";
  sha256: string;
  bytes: number;
  license: string;
  /** Where the licence text was published, when it has one. */
  licenseUrl?: string;
  coverage?: { required: number; present: number; missing: string[] };
  selectable?: boolean;
};

type FontPackBase = {
  pack: string;
  version: string;
  format: 1;
  public: boolean;
  sources: PackSource[];
};

export type FontPackManifest = FontPackBase &
  (
    | {
        strategy: "per-page";
        files: {
          page: number;
          platform: "web" | "rn";
          file: string;
          source: string;
          sha256: string;
          bytes: number;
        }[];
      }
    | {
        strategy: "single";
        role: "text" | "ayah";
        default: string;
        variants: FontVariant[];
      }
  );

const fallbackWarnings = new Set<string>();

export function pickFontVariant(
  manifest: FontPackManifest,
  requested?: string,
): FontVariant {
  if (manifest.strategy !== "single") {
    throw new Error(`Font pack ${manifest.pack} does not have variants`);
  }
  const fallback = manifest.variants.find((entry) => entry.id === manifest.default);
  if (!fallback) {
    throw new Error(`Default font variant missing from pack ${manifest.pack}`);
  }
  if (requested === undefined || requested === fallback.id) return fallback;

  const variant = manifest.variants.find((entry) => entry.id === requested);
  if (variant && variant.selectable !== false) return variant;

  const key = `${manifest.pack}\0${requested}`;
  if (!fallbackWarnings.has(key)) {
    fallbackWarnings.add(key);
    console.warn(
      variant
        ? `Font variant ${requested} is not selectable in pack ${manifest.pack}; using ${fallback.id}`
        : `Unknown font variant ${requested} in pack ${manifest.pack}; using ${fallback.id}`,
    );
  }
  return fallback;
}
