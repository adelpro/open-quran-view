import { WARSH_AHKAM_CLASSES, getAhkamRuleColors } from "./ahkam-classes";
import type { Word } from "./types";

const HAFS_RULE_COLORS = getAhkamRuleColors("hafs") ?? {};
const WARSH_RULE_COLORS = getAhkamRuleColors("warsh") ?? {};

/**
 * Colours for the ahkam rule ids carried by word-level packs.
 * Rules that describe the writing rather than the voice (hamzat_wasl,
 * lam_shamsiyyah, silent) stay uncoloured on purpose.
 *
 * Derived from per-riwaya `AhkamColorClass` definitions (backed by
 * `AHKAM_PALETTE`). Kept as a backward-compatible flat map where Hafs wins on
 * shared keys (`madd_muttasil`, `madd_munfasil`). Callers passing a Warsh
 * `precedence` resolve Warsh colours via `getAhkamRuleColors("warsh")` so
 * Warsh madd rules stay unified under `AHKAM_PALETTE.madd`.
 */
export const TAJWEED_COLORS: Readonly<Record<string, string>> = {
  ...WARSH_RULE_COLORS,
  ...HAFS_RULE_COLORS,
};

/**
 * Warsh rule classes. A class, not a rule, is the unit of colour precedence:
 * the pack's ranges overlap on 4,041 covering pairs, and `taqlil` must win
 * over the `madd` it sits inside even though madd is emitted later.
 *
 * `ishmam` is deliberately absent: it is a rare lexical mark that stays
 * uncoloured instead of claiming a legend entry.
 */
export const WARSH_AHKAM_GROUPS: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(
    WARSH_AHKAM_CLASSES.map((entry) => [entry.id, entry.rules]),
  );

function ruleColorMap(
  precedence?: readonly string[],
): Readonly<Record<string, string>> {
  return precedence ? WARSH_RULE_COLORS : TAJWEED_COLORS;
}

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

  const colors = ruleColorMap(precedence);
  const segments: WordSegment[] = [];
  let index = 0;
  while (index < chars.length) {
    const rule = owner[index];
    let end = index;
    while (end < chars.length && owner[end] === rule) end++;
    segments.push({
      text: chars.slice(index, end).join(""),
      rule,
      color: rule ? (colors[rule] ?? null) : null,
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

  const colors = ruleColorMap(precedence);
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
        color: cluster.rule ? (colors[cluster.rule] ?? null) : null,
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
  const colors = ruleColorMap(precedence);
  const counts = new Map<string, number>();
  const ranksByRule = new Map<string, number>();
  for (let i = 0; i < owner.length; i++) {
    const rule = owner[i];
    if (!rule || !colors[rule]) continue;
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
  return best ? (colors[best] ?? null) : null;
}