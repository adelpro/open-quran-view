import type { Word } from "./types";

/**
 * Colours for the cpfair rule ids carried by word-level ahkam packs.
 * Rules that describe the writing rather than the voice (hamzat_wasl,
 * lam_shamsiyyah, silent) stay uncoloured on purpose.
 */
export const TAJWEED_COLORS: Readonly<Record<string, string>> = {
  madd_2: "#0b8043",
  madd_246: "#e37400",
  madd_6: "#0b8043",
  madd_muttasil: "#e37400",
  madd_munfasil: "#e37400",
  ghunnah: "#1e8e3e",
  qalqalah: "#d01884",
  idghaam_ghunnah: "#c5221f",
  idghaam_no_ghunnah: "#c5221f",
  idghaam_shafawi: "#b06000",
  idghaam_mutajanisayn: "#b06000",
  idghaam_mutaqaribayn: "#b06000",
  ikhfa: "#8430ce",
  ikhfa_shafawi: "#8430ce",
  iqlab: "#1967d2",
};

export interface WordSegment {
  text: string;
  rule: string | null;
  color: string | null;
}

/**
 * Splits a word into coloured runs.
 *
 * Ranges are codepoint offsets into the word's own text. Where ranges overlap,
 * the later annotation wins, which is the order cpfair emits them in; the
 * result is non-overlapping and covers the word exactly.
 */
export function wordSegments(word: Word): WordSegment[] {
  const chars = Array.from(word.text ?? "");
  const runs = word.tajweed;
  if (!chars.length) return [];
  if (!runs || runs.length === 0) {
    return [{ text: word.text, rule: null, color: null }];
  }

  const owner: (string | null)[] = new Array(chars.length).fill(null);
  for (const [start, end, rule] of runs) {
    for (let i = Math.max(0, start); i < Math.min(end, chars.length); i++) {
      owner[i] = rule;
    }
  }

  const segments: WordSegment[] = [];
  let index = 0;
  while (index < chars.length) {
    const rule = owner[index];
    let end = index;
    while (end < chars.length && owner[end] === rule) end++;
    segments.push({
      text: chars.slice(index, end).join(""),
      rule,
      color: rule ? (TAJWEED_COLORS[rule] ?? null) : null,
    });
    index = end;
  }
  return segments;
}
