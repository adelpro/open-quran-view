import { getTajweedUrl } from "./static/data";

/**
 * The tajweed rules produced by `scripts/build-tajweed.ts` from the
 * cpfair/quran-tajweed annotations. Order is stable; do not reorder.
 */
export const TAJWEED_RULES = [
  "hamzat_wasl",
  "madd_2",
  "madd_246",
  "madd_6",
  "madd_munfasil",
  "madd_muttasil",
  "ghunnah",
  "idghaam_ghunnah",
  "idghaam_no_ghunnah",
  "idghaam_shafawi",
  "idghaam_mutajanisayn",
  "idghaam_mutaqaribayn",
  "ikhfa",
  "ikhfa_shafawi",
  "iqlab",
  "qalqalah",
  "lam_shamsiyyah",
  "silent",
] as const;

export type TajweedRule = (typeof TAJWEED_RULES)[number];

/** `[start, end, rule]` over the codepoints of a single word. `end` is exclusive. */
export type TajweedRun = [start: number, end: number, rule: TajweedRule];

/** `[position, runs]` where position is 1-based within the ayah. */
export type TajweedWord = [position: number, runs: TajweedRun[]];

/** Ayah key (`surah:verse`) to the words that carry annotations. */
export type TajweedData = Record<string, TajweedWord[]>;

export type TajweedSegment = {
  text: string;
  rule: TajweedRule | null;
};

/**
 * Fixed palette. Light values sit on `#fafafa`, dark values on `#1a1a2e`.
 * Kept in one place so a future `tajweedColors` prop has something to merge
 * over.
 */
export const TAJWEED_COLORS: Record<TajweedRule, { light: string; dark: string }> = {
  hamzat_wasl: { light: "#64748b", dark: "#94a3b8" },
  madd_2: { light: "#c2410c", dark: "#fdba74" },
  madd_246: { light: "#a16207", dark: "#fde047" },
  madd_6: { light: "#7c2d12", dark: "#fed7aa" },
  madd_munfasil: { light: "#b45309", dark: "#fcd34d" },
  madd_muttasil: { light: "#d97706", dark: "#fbbf24" },
  ghunnah: { light: "#15803d", dark: "#4ade80" },
  idghaam_ghunnah: { light: "#0f766e", dark: "#2dd4bf" },
  idghaam_no_ghunnah: { light: "#6d28d9", dark: "#c4b5fd" },
  idghaam_shafawi: { light: "#7e22ce", dark: "#d8b4fe" },
  idghaam_mutajanisayn: { light: "#9333ea", dark: "#e9d5ff" },
  idghaam_mutaqaribayn: { light: "#a21caf", dark: "#f5d0fe" },
  ikhfa: { light: "#0e7490", dark: "#67e8f9" },
  ikhfa_shafawi: { light: "#0369a1", dark: "#7dd3fc" },
  iqlab: { light: "#1d4ed8", dark: "#93c5fd" },
  qalqalah: { light: "#b91c1c", dark: "#fca5a5" },
  lam_shamsiyyah: { light: "#8b5e34", dark: "#e7c9a9" },
  silent: { light: "#94a3b8", dark: "#8b93a7" },
};

let cache: TajweedData | null = null;
let inflight: Promise<TajweedData> | null = null;

export async function loadTajweed(): Promise<TajweedData> {
  if (cache) return cache;
  if (inflight) return inflight;

  inflight = (async () => {
    const url = getTajweedUrl();
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Failed to load tajweed data from ${url}: ${response.status} ${response.statusText}`,
      );
    }
    const data = (await response.json()) as TajweedData;
    cache = data;
    inflight = null;
    return data;
  })();

  try {
    return await inflight;
  } catch (error) {
    inflight = null;
    throw error;
  }
}

export function clearTajweedCache(): void {
  cache = null;
  inflight = null;
}

export function getTajweedRuns(
  data: TajweedData | null,
  surah: number,
  verse: number,
  position: number,
): TajweedRun[] | null {
  if (!data) return null;
  const words = data[`${surah}:${verse}`];
  if (!words) return null;
  const word = words.find(([wordPosition]) => wordPosition === position);
  return word ? word[1] : null;
}

/**
 * Splits `text` into consecutive segments, one per distinct rule.
 *
 * Indices are codepoint offsets so a run can never split a trailing combining
 * mark off its letter. Runs are clamped to the word; overlapping runs are
 * flattened with the narrower run winning (a qalqalah on one letter beats a
 * madd spanning several) and equal widths going to the later run.
 *
 * The caller must render the segments inline: the concatenated text is the
 * original word, which is what keeps Arabic shaping intact.
 */
export function buildWordRuns(
  text: string,
  runs: readonly TajweedRun[],
): TajweedSegment[] {
  const codepoints = Array.from(text);
  if (codepoints.length === 0) return [];

  const owner: (TajweedRule | null)[] = new Array(codepoints.length).fill(null);
  const width: number[] = new Array(codepoints.length).fill(Infinity);

  for (const run of runs) {
    if (!Array.isArray(run) || run.length < 3) continue;
    const start = Math.max(0, Math.trunc(run[0]));
    const end = Math.min(codepoints.length, Math.trunc(run[1]));
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (end <= start) continue;

    const span = end - start;
    for (let index = start; index < end; index++) {
      if (span <= width[index]) {
        width[index] = span;
        owner[index] = run[2];
      }
    }
  }

  const segments: TajweedSegment[] = [];
  let start = 0;
  for (let index = 1; index <= codepoints.length; index++) {
    if (index === codepoints.length || owner[index] !== owner[start]) {
      segments.push({
        text: codepoints.slice(start, index).join(""),
        rule: owner[start],
      });
      start = index;
    }
  }

  return segments;
}