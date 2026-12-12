/**
 * Which data ships inside the package.
 *
 * A layout is bundled unless its descriptor sets `bundled: false`. Everything
 * that writes or copies data (tsup, the static generators, the publish gate)
 * derives its pack list from here, so an opt-in riwaya can live in the
 * repository without reaching the tarball.
 */
import { LAYOUT_IDS, type LayoutId } from "./ids";
import { LAYOUTS } from "./layouts";
import type { LayoutDescriptor } from "./types";

export function isBundledLayout(id: LayoutId): boolean {
  // `LAYOUTS` is `as const`, so its inferred members only carry the keys the
  // literals actually spell today. Widening to the descriptor keeps the
  // optional flag visible before any layout sets it.
  const layout: LayoutDescriptor = LAYOUTS[id];
  return layout.bundled !== false;
}

export function bundledLayoutIds(): LayoutId[] {
  return LAYOUT_IDS.filter(isBundledLayout);
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}

export function bundledTextPackIds(): string[] {
  return unique(bundledLayoutIds().map((id) => LAYOUTS[id].text.id));
}

export function bundledFontPackIds(): string[] {
  const ids: string[] = [];
  for (const layout of bundledLayoutIds()) {
    const { text, ayah } = LAYOUTS[layout].fonts;
    ids.push(text.id);
    if (ayah) ids.push(ayah.id);
  }
  return unique(ids);
}

export function isBundledTextPack(id: string): boolean {
  return bundledTextPackIds().includes(id);
}

export function isBundledFontPack(id: string): boolean {
  return bundledFontPackIds().includes(id);
}
