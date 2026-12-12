/**
 * The mushaf layouts compiled into this build.
 *
 * A layout id is public API: once shipped it is never renamed, because
 * consumers put it in markup (`mushaf-layout="hafs-tanzil-unicode"`) and in saved state.
 * Adding a layout is a deliberate, type-checked change: every exhaustive
 * `MushafLayout` switch has to be revisited, but components read behaviour
 * from the layout descriptor instead of comparing ids, so no renderer needs
 * to change for a variant of an existing encoding.
 *
 * Naming: `<riwaya>[-<tariq>]-<encoding>`, e.g. `warsh-azraq-qud-unicode`.
 * The encoding is `qcf-v2`, `qcf-v4` (COLRv1 colours baked in) or
 * `unicode` (real Uthmani text drawn with one global font).
 */
export const LAYOUT_IDS = [
  "hafs-tanzil-unicode",
  "hafs-madani-unicode",
  "warsh-azraq-qud-unicode",
  "warsh-azraq-madani-unicode",
  "qalun-madani-unicode",
  "susi-madani-unicode",
  "shubah-madani-unicode",
  "bazzi-madani-unicode",
  "duri-madani-unicode",
] as const;

export type LayoutId = (typeof LAYOUT_IDS)[number];

export function isLayoutId(value: string): value is LayoutId {
  return (LAYOUT_IDS as readonly string[]).includes(value);
}
