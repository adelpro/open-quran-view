import type { Word } from "./types";

/**
 * Colours for the ahkam rule ids carried by word-level packs.
 * Rules that describe the writing rather than the voice (hamzat_wasl,
 * lam_shamsiyyah, silent) stay uncoloured on purpose.
 *
 * The Hafs pack uses cpfair's ids; the Warsh pack uses the phonemizer's, which
 * are grouped into the nine Warsh classes below rather than given their own
 * palettes. \`iqlab\` is shared by both packs and keeps the colour it has.
 */
const MADD = "#e0a63c";
const GHUNNAH = "#58b4ae";
const QALQALAH = "#d96a6a";
const IDGHAM = "#8f7fd4";
const IKHFA = "#6a9fd9";
const HAMZ = "#357a1c";
const TAQLIL = "#b84a0c";
const LAM_RAA = "#1d4f91";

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

  // Warsh (quranic-phonemizer 3.0.5): one colour per class.
  madd_lazim: MADD,
  madd_arid_lissukun: MADD,
  madd_leen: MADD,
  madd_silah: MADD,
  madd_badal: MADD,
  madd_mim_al_jam: MADD,
  madd_leen_mahmuz: MADD,
  madd_yaa_zawaid: MADD,
  ghunnah_mushaddadah: GHUNNAH,
  qalqala_sughra: QALQALAH,
  qalqala_kubra: QALQALAH,
  qalqala_akbar: QALQALAH,
  idgham_bi_ghunnah: IDGHAM,
  idgham_bila_ghunnah: IDGHAM,
  idgham_shafawi: IDGHAM,
  idgham_mutajanisayn_kamil: IDGHAM,
  idgham_mutajanisayn_naqis: IDGHAM,
  idgham_mutaqaribayn: IDGHAM,
  ikhfaa: IKHFA,
  ikhfaa_shafawi: IKHFA,
  naql: HAMZ,
  ibdal_hamza: HAMZ,
  tashil: HAMZ,
  taqlil: TAQLIL,
  imala: TAQLIL,
  warsh_lam_taghliz: LAM_RAA,
  warsh_raa_tarqeeq: LAM_RAA,
};

/**
 * Warsh rule classes. A class, not a rule, is the unit of colour precedence:
 * the pack's ranges overlap on 4,041 covering pairs, and \`taqlil\` must win
 * over the \`madd\` it sits inside even though madd is emitted later.
 *
 * \`ishmam\` is deliberately absent: it is a rare lexical mark that stays
 * uncoloured instead of claiming a legend entry.
 */
export const WARSH_AHKAM_GROUPS: Readonly<Record<string, readonly string[]>> = {
  taqlil: ["taqlil", "imala"],
  hamz: ["naql", "ibdal_hamza", "tashil"],
  lam_raa: ["warsh_lam_taghliz", "warsh_raa_tarqeeq"],
  qalqalah: ["qalqala_sughra", "qalqala_kubra", "qalqala_akbar"],
  iqlab: ["iqlab"],
  ikhfa: ["ikhfaa", "ikhfaa_shafawi"],
  idgham: [
    "idgham_bi_ghunnah",
    "idgham_bila_ghunnah",
    "idgham_shafawi",
    "idgham_mutajanisayn_kamil",
    "idgham_mutajanisayn_naqis",
    "idgham_mutaqaribayn",
  ],
  ghunnah: ["ghunnah_mushaddadah"],
  madd: [
    "madd_muttasil",
    "madd_munfasil",
    "madd_lazim",
    "madd_arid_lissukun",
    "madd_leen",
    "madd_silah",
    "madd_badal",
    "madd_mim_al_jam",
    "madd_leen_mahmuz",
    "madd_yaa_zawaid",
  ],
};

export interface WordSegment {
  text: string;
  rule: string | null;
  color: string | null;
}

const ranksByPrecedence = new WeakMap<readonly string[], ReadonlyMap<string, number>>();

function ranksFor(precedence: readonly string[]): ReadonlyMap<string, number> {
  const cached = ranksByPrecedence.get(precedence);
  if (cached) return cached;
  const ranks = new Map<string, number>();
  precedence.forEach((group, index) => {
    for (const rule of WARSH_AHKAM_GROUPS[group] ?? []) {
      if (!ranks.has(rule)) ranks.set(rule, index);
    }
  });
  ranksByPrecedence.set(precedence, ranks);
  return ranks;
}

const ZWJ = "\u200D";
const DUAL_JOINING = new Set(Array.from("ئبتثجحخسشصضطظعغفقكلمنهىيـٮٯپچکگی"));
const RIGHT_JOINING = new Set(Array.from("اأإآٱةدذرزوؤےٲٳٵۀۃۓ"));
const ALIF_CHARS = new Set(Array.from("اأإآٱ"));

function isArabicMark(ch: string): boolean {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return false;
  return (
    (cp >= 0x0610 && cp <= 0x061a) ||
    (cp >= 0x064b && cp <= 0x065f) ||
    cp === 0x0670 ||
    (cp >= 0x06d6 && cp <= 0x06dc) ||
    (cp >= 0x06df && cp <= 0x06e4) ||
    (cp >= 0x06e7 && cp <= 0x06e8) ||
    (cp >= 0x06ea && cp <= 0x06ed) ||
    (cp >= 0x08d3 && cp <= 0x08ff)
  );
}

function isDualJoining(ch: string): boolean {
  return DUAL_JOINING.has(ch);
}

function isRightJoining(ch: string): boolean {
  if (RIGHT_JOINING.has(ch)) return true;
  const cp = ch.codePointAt(0);
  return cp !== undefined && cp >= 0x0870 && cp <= 0x088e;
}

function isAlif(ch: string): boolean {
  return ALIF_CHARS.has(ch);
}

function resolveWordOwners(
  word: Word,
  precedence?: readonly string[],
): {
  chars: string[];
  owner: (string | null)[];
  rank: number[];
  hasRuns: boolean;
} {
  const chars = Array.from(word.text ?? "");
  const runs = word.tajweed;
  const hasRuns = Boolean(runs && runs.length > 0);
  const owner: (string | null)[] = new Array(chars.length).fill(null);
  const rank: number[] = new Array(chars.length).fill(Number.POSITIVE_INFINITY);
  if (!chars.length || !runs || !hasRuns) {
    return { chars, owner, rank, hasRuns };
  }

  const ranks = precedence ? ranksFor(precedence) : undefined;
  const ungrouped = precedence?.length ?? 0;
  for (const [start, end, rule] of runs) {
    const value = ranks ? (ranks.get(rule) ?? ungrouped) : 0;
    for (let i = Math.max(0, start); i < Math.min(end, chars.length); i++) {
      if (value <= rank[i]) {
        owner[i] = rule;
        rank[i] = value;
      }
    }
  }
  return { chars, owner, rank, hasRuns };
}

/**
 * Splits a word into coloured runs.
 *
 * Ranges are codepoint offsets into the word's own text. Without
 * \`precedence\` the later annotation wins, which is the order the Hafs pack
 * emits them in; the result is non-overlapping and covers the word exactly.
 *
 * Pass a group precedence (highest first) for a pack whose ranges overlap:
 * the highest-ranked covering rule colours a codepoint, ties are still decided
 * by the later range, and rules in no group lose to every grouped one.
 */
export function wordSegments(
  word: Word,
  precedence?: readonly string[],
): WordSegment[] {
  const { chars, owner, hasRuns } = resolveWordOwners(word, precedence);
  if (!chars.length) return [];
  if (!hasRuns) {
    return [{ text: word.text, rule: null, color: null }];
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

/**
 * Splits a word into coloured runs that React Native can shape safely.
 *
 * React Native shapes each styled nested Text run on its own, so a colour
 * boundary inside an Arabic word breaks joins unless the runs carry their
 * joining context. This helper keeps combining marks with their base letter,
 * keeps lam-alif ligatures in one run, and inserts U+200D at boundaries where
 * the two sides must still join. Strip U+200D to recover the original text.
 */
export function rnWordSegments(
  word: Word,
  precedence?: readonly string[],
): WordSegment[] {
  const { chars, owner, rank, hasRuns } = resolveWordOwners(word, precedence);
  if (!chars.length) return [];
  if (!hasRuns) {
    return [{ text: word.text, rule: null, color: null }];
  }

  interface Cluster {
    start: number;
    end: number;
    base: string;
    rule: string | null;
    rank: number;
  }

  const clusters: Cluster[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (isArabicMark(ch) && clusters.length > 0) {
      const current = clusters[clusters.length - 1];
      current.end = i + 1;
      if (owner[i] && (!current.rule || rank[i] < current.rank)) {
        current.rule = owner[i];
        current.rank = rank[i];
      }
    } else {
      clusters.push({
        start: i,
        end: i + 1,
        base: ch,
        rule: owner[i],
        rank: rank[i],
      });
    }
  }

  for (let k = 0; k < clusters.length - 1; k++) {
    const first = clusters[k];
    const second = clusters[k + 1];
    if (
      first.base === "ل" &&
      isAlif(second.base) &&
      first.rule !== second.rule
    ) {
      const winner = !first.rule
        ? second
        : !second.rule
          ? first
          : second.rank < first.rank
            ? second
            : first;
      first.rule = winner.rule;
      first.rank = winner.rank;
      second.rule = winner.rule;
      second.rank = winner.rank;
    }
  }

  interface RnSegment {
    text: string;
    rule: string | null;
    color: string | null;
    firstBase: string;
    lastBase: string;
  }

  const segments: RnSegment[] = [];
  for (const cluster of clusters) {
    const text = chars.slice(cluster.start, cluster.end).join("");
    const prev = segments[segments.length - 1];
    if (prev && prev.rule === cluster.rule) {
      prev.text += text;
      prev.lastBase = cluster.base;
    } else {
      segments.push({
        text,
        rule: cluster.rule,
        color: cluster.rule ? (TAJWEED_COLORS[cluster.rule] ?? null) : null,
        firstBase: cluster.base,
        lastBase: cluster.base,
      });
    }
  }

  if (segments.length > 1) {
    for (let i = 0; i < segments.length - 1; i++) {
      if (
        isDualJoining(segments[i].lastBase) &&
        (isDualJoining(segments[i + 1].firstBase) ||
          isRightJoining(segments[i + 1].firstBase))
      ) {
        segments[i].text += ZWJ;
        segments[i + 1].text = ZWJ + segments[i + 1].text;
      }
    }
  }

  return segments.map(({ text, rule, color }) => ({ text, rule, color }));
}
/**
 * The colour a whole word may carry when a host draws it as one run.
 *
 * Kept for hosts that prefer whole-word colouring; the RN view colours exact
 * letters with rnWordSegments. The rule covering the most codepoints wins, and
 * a tie goes to the earlier rule in the pack's precedence order.
 */
export function wordAhkamColor(
  word: Word,
  precedence?: readonly string[],
): string | null {
  const { chars, owner, rank, hasRuns } = resolveWordOwners(word, precedence);
  if (!chars.length || !hasRuns) return null;
  const ungrouped = precedence?.length ?? 0;

  // Writing marks (hamzat_wasl, lam_shamsiyyah, silent) carry no colour and
  // must not win a tie against a rule that does: on page 1 nearly every word
  // has one codepoint per rule, so counting them would leave the page black.
  const counts = new Map<string, number>();
  const ranksByRule = new Map<string, number>();
  for (let i = 0; i < owner.length; i++) {
    const rule = owner[i];
    if (!rule || !TAJWEED_COLORS[rule]) continue;
    counts.set(rule, (counts.get(rule) ?? 0) + 1);
    ranksByRule.set(rule, rank[i]);
  }
  if (counts.size === 0) return null;

  let best: string | null = null;
  let bestCount = 0;
  let bestRank = Number.POSITIVE_INFINITY;
  for (const [rule, count] of counts) {
    const ruleRank = ranksByRule.get(rule) ?? ungrouped;
    if (count > bestCount || (count === bestCount && ruleRank < bestRank)) {
      best = rule;
      bestCount = count;
      bestRank = ruleRank;
    }
  }
  return best ? (TAJWEED_COLORS[best] ?? null) : null;
}