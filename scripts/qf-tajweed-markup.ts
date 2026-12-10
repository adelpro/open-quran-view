/**
 * Parser for the `text_uthmani_tajweed` field of the Quran Foundation Content
 * API v4.
 *
 * The field is the word's Uthmani text with per-character annotations wrapped
 * in `<rule class=NAME>` / `</rule>`. Three details make it worth its own
 * module:
 *
 *   - Tags are unquoted (`class=ghunnah`) and nest up to two levels, e.g.
 *     `<rule class=madda_normal><rule class=custom-alef-maksora>ٰ</rule></rule>`.
 *   - Text is HTML-escaped in spots: `&lt;`, `&gt;` and `&amp;` have to be
 *     decoded, but only after the tags have been read, or an escaped tag in
 *     the text would be mistaken for markup.
 *   - Offsets are produced by this same pass over the decoded text, so they
 *     cannot drift from the string they annotate.
 *
 * `custom-alef-maksora` is not a recitation rule: it marks the alef-maksora
 * glyph and is counted in `hints`, never emitted as a range.
 */

/** Rules the API can carry. Anything else fails the build. */
export const QF_TAJWEED_RULES = [
  "ham_wasl",
  "madda_normal",
  "madda_permissible",
  "madda_obligatory_mottasel",
  "madda_obligatory_monfasel",
  "madda_necessary",
  "ghunnah",
  "idgham_ghunnah",
  "idgham_wo_ghunnah",
  "idgham_shafawi",
  "idgham_mutajanisayn",
  "idgham_mutaqaribayn",
  "ikhafa",
  "ikhafa_shafawi",
  "iqlab",
  "qalaqah",
  "laam_shamsiyah",
  "slnt",
] as const;

/** Annotations that describe a glyph, not a reading. Dropped from the ranges. */
export const QF_GLYPH_HINTS = ["custom-alef-maksora"] as const;

export type QfTajweedRule = (typeof QF_TAJWEED_RULES)[number];
export type QfGlyphHint = (typeof QF_GLYPH_HINTS)[number];

/** Half-open codepoint span inside one word. */
export type QfRun = { start: number; end: number; rule: QfTajweedRule };

export type ParsedWord = {
  text: string;
  /** Sorted, non-overlapping; nested rules are flattened by specificity. */
  ranges: QfRun[];
  /** Glyph hints removed from `ranges`, counted for the build report. */
  hints: Record<string, number>;
  /** ASCII characters dropped from the text by `stripAscii`. */
  stripped: string[];
  /** Deepest nesting the word's markup reached (0 for plain text). */
  depth: number;
};

export type QfMarkupErrorCode =
  | "empty-text"
  | "ascii"
  | "space"
  | "orphan-close"
  | "unclosed-rule"
  | "malformed-tag"
  | "unknown-rule"
  | "range-outside"
  | "range-overlap";

export class QfMarkupError extends Error {
  constructor(
    readonly code: QfMarkupErrorCode,
    message: string,
    readonly detail?: string,
  ) {
    super(message);
    this.name = "QfMarkupError";
  }
}

const OPEN = "<rule class=";
const CLOSE = "</rule>";
const CLASS_NAME = /^[a-z][a-z0-9_-]*$/;
const ASCII = /[\x00-\x7f]/;
const ENTITY = /&(lt|gt|amp);/g;

const RULE_SET = new Set<string>(QF_TAJWEED_RULES);
const HINT_SET = new Set<string>(QF_GLYPH_HINTS);

/** Decodes the three entities the API uses. One pass, so nothing decodes twice. */
export function unescapeQfEntities(value: string): string {
  return value.replace(ENTITY, (_match, name: string) =>
    name === "lt" ? "<" : name === "gt" ? ">" : "&",
  );
}

type Frame = { rule: string; start: number; depth: number; order: number };
type ClosedFrame = Frame & { end: number };

export type ParseOptions = {
  /**
   * Drop ASCII characters from the text instead of rejecting the word, and
   * report them in `stripped`. Only the build script uses this, and only for
   * the words it has pinned as upstream defects.
   */
  stripAscii?: boolean;
};

/**
 * Parses one word. Throws `QfMarkupError` instead of guessing: a rejected word
 * has no safe text, so the caller decides what to report.
 */
export function parseQfTajweed(
  raw: string,
  options: ParseOptions = {},
): ParsedWord {
  const chars: string[] = [];
  const frames: Frame[] = [];
  const closed: ClosedFrame[] = [];
  const hints: Record<string, number> = {};
  const stripped: string[] = [];
  let order = 0;
  let depth = 0;
  let index = 0;

  while (index < raw.length) {
    if (raw.startsWith(OPEN, index)) {
      const close = raw.indexOf(">", index + OPEN.length);
      if (close < 0) {
        throw new QfMarkupError(
          "malformed-tag",
          `Unterminated tag at ${index}`,
          raw.slice(index),
        );
      }
      const rule = raw.slice(index + OPEN.length, close);
      if (!CLASS_NAME.test(rule)) {
        throw new QfMarkupError(
          "malformed-tag",
          `Malformed class name ${JSON.stringify(rule)} at ${index}`,
          rule,
        );
      }
      if (!RULE_SET.has(rule) && !HINT_SET.has(rule)) {
        throw new QfMarkupError("unknown-rule", `Unknown rule ${rule}`, rule);
      }
      frames.push({ rule, start: chars.length, depth: frames.length + 1, order });
      depth = Math.max(depth, frames.length);
      order++;
      index = close + 1;
      continue;
    }

    if (raw.startsWith(CLOSE, index)) {
      const frame = frames.pop();
      if (!frame) {
        throw new QfMarkupError(
          "orphan-close",
          `Close tag without an open tag at ${index}`,
          raw.slice(Math.max(0, index - 12), index + CLOSE.length),
        );
      }
      if (HINT_SET.has(frame.rule)) {
        hints[frame.rule] = (hints[frame.rule] ?? 0) + 1;
      } else {
        closed.push({ ...frame, end: chars.length });
      }
      index += CLOSE.length;
      continue;
    }

    if (raw[index] === "<") {
      throw new QfMarkupError(
        "malformed-tag",
        `Unexpected "<" at ${index}`,
        raw.slice(index, index + 16),
      );
    }

    const next = raw.indexOf("<", index);
    const chunk = raw.slice(index, next < 0 ? raw.length : next);
    for (const char of unescapeQfEntities(chunk)) {
      if (options.stripAscii && ASCII.test(char)) {
        stripped.push(char);
      } else {
        chars.push(char);
      }
    }
    index += chunk.length;
  }

  if (frames.length > 0) {
    const frame = frames[frames.length - 1];
    throw new QfMarkupError(
      "unclosed-rule",
      `Unclosed <rule class=${frame.rule}>`,
      frame.rule,
    );
  }

  const text = chars.join("");
  if (text.length === 0) {
    throw new QfMarkupError("empty-text", "The word has no text", raw);
  }
  if (text.includes(" ")) {
    throw new QfMarkupError("space", "The word contains a space", text);
  }
  const ascii = text.match(ASCII);
  if (ascii) {
    throw new QfMarkupError(
      "ascii",
      `The word contains ASCII ${JSON.stringify(ascii[0])}`,
      text,
    );
  }

  const ranges = flatten(chars.length, closed);
  validateParsedWord(text, ranges);
  return { text, ranges, hints, stripped, depth };
}

/**
 * Resolves nesting into one rule per codepoint, then coalesces.
 *
 * Precedence matches `buildWordRuns`: the narrower span wins, and on equal
 * spans the later one wins. Parents sort before their children because `depth`
 * comes first, so a nested rule always paints over the rule that contains it.
 */
function flatten(length: number, closed: readonly ClosedFrame[]): QfRun[] {
  const owner: (string | null)[] = new Array(length).fill(null);
  const width: number[] = new Array(length).fill(Number.POSITIVE_INFINITY);

  for (const frame of [...closed].sort(
    (a, b) => a.depth - b.depth || a.order - b.order,
  )) {
    const span = frame.end - frame.start;
    for (let index = frame.start; index < frame.end; index++) {
      if (span <= width[index]) {
        width[index] = span;
        owner[index] = frame.rule;
      }
    }
  }

  const ranges: QfRun[] = [];
  let start = 0;
  for (let index = 1; index <= length; index++) {
    if (index === length || owner[index] !== owner[start]) {
      const rule = owner[start];
      if (rule !== null) {
        ranges.push({ start, end: index, rule: rule as QfTajweedRule });
      }
      start = index;
    }
  }
  return ranges;
}

/** Belt and braces: a range that does not fit its word is a build failure. */
export function validateParsedWord(text: string, ranges: readonly QfRun[]): void {
  const length = Array.from(text).length;
  let cursor = 0;
  for (const run of ranges) {
    if (run.start < 0 || run.end > length || run.end <= run.start) {
      throw new QfMarkupError(
        "range-outside",
        `Range ${run.rule} [${run.start}, ${run.end}] falls outside a ${length}-codepoint word`,
        run.rule,
      );
    }
    if (run.start < cursor) {
      throw new QfMarkupError(
        "range-overlap",
        `Range ${run.rule} [${run.start}, ${run.end}] overlaps the previous run ending at ${cursor}`,
        run.rule,
      );
    }
    cursor = run.end;
  }
}
