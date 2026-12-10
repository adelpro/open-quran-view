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

export function pickFontVariant(
  manifest: FontPackManifest,
  requested?: string,
): FontVariant {
  if (manifest.strategy !== "single") {
    throw new Error(`Font pack ${manifest.pack} does not have variants`);
  }
  const variant =
    manifest.variants.find((entry) => entry.id === requested) ??
    manifest.variants.find((entry) => entry.id === manifest.default);
  if (!variant) {
    throw new Error(`Default font variant missing from pack ${manifest.pack}`);
  }
  return variant;
}
