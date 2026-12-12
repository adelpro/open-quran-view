/**
 * Moves the QUD ahkam ranges from the V21 corpus onto the V30 printed text.
 *
 * The two editions agree word for word on 6,212 of 6,214 ayat. The other two
 * (27:20 and 36:21) split «مَالِے» / «وَمَالِيَ» into «مَا» + «لِے» / «وَمَا» +
 * «لِيَ», so a positional map lands every later range on the wrong word. This
 * module aligns the two ayat by their base letters instead: every range is
 * carried over by the letters it covers, never by its index.
 *
 * The ranges are codepoint offsets into a word, as the pack stores them, and
 * they stay that way. Alignment only decides which V30 word a covered letter
 * belongs to and where that letter sits in it.
 */

export type AhkamRange = [start: number, end: number, rule: string];

export interface AhkamWord {
  text: string;
  ranges: AhkamRange[];
}

/**
 * Base letters only: marks, waqf signs and tatweel are removed, and the hamza
 * seats are folded, because V21 and V30 disagree on the seat (يئ against ئ)
 * without disagreeing on the word. Arabic Extended-B alefs fold to a plain
 * alef for the same reason.
 */
export function baseLetter(codepoint: number): number | null {
  if (codepoint >= 0x0870 && codepoint <= 0x0882) return 0x0627;
  if (codepoint === 0x0622 || codepoint === 0x0623 || codepoint === 0x0625 || codepoint === 0x0671) return 0x0627;
  if (codepoint === 0x0624) return 0x0648;
  if (codepoint === 0x0626 || codepoint === 0x0649) return 0x064A;
  // A standalone hamza is a letter in one edition and a combining mark in the
  // other (2:71: «ءْ» against «ٔ»), so it never takes part in alignment.
  if (codepoint === 0x0621) return null;
  if (codepoint >= 0x0622 && codepoint <= 0x063A) return codepoint;
  if (codepoint >= 0x0641 && codepoint <= 0x064A) return codepoint;
  if (codepoint >= 0x0671 && codepoint <= 0x06D3) return codepoint;
  return null;
}

/** Codepoint index of every base letter in a word, in reading order. */
export function letterPositions(text: string): number[] {
  const positions: number[] = [];
  Array.from(text).forEach((character, index) => {
    if (baseLetter(character.codePointAt(0)!) !== null) positions.push(index);
  });
  return positions;
}

interface Letter {
  /** Codepoint index inside the word. */
  offset: number;
  /** Index of the word that owns the letter. */
  word: number;
  /** Folded codepoint, for comparison. */
  base: number;
}

function lettersOf(words: readonly string[]): Letter[] {
  const letters: Letter[] = [];
  words.forEach((text, word) => {
    for (const offset of letterPositions(text)) {
      letters.push({ offset, word, base: baseLetter(Array.from(text)[offset].codePointAt(0)!)! });
    }
  });
  return letters;
}

/** Longest common subsequence over the folded letters; returns 21→30 indices. */
function align(left: readonly Letter[], right: readonly Letter[]): number[] {
  const map = new Array<number>(left.length).fill(-1);
  const rows = left.length + 1;
  const columns = right.length + 1;
  const table = new Uint16Array(rows * columns);
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      table[i * columns + j] =
        left[i].base === right[j].base
          ? table[(i + 1) * columns + j + 1] + 1
          : Math.max(table[(i + 1) * columns + j], table[i * columns + j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i].base === right[j].base) {
      map[i] = j;
      i++;
      j++;
    } else if (table[(i + 1) * columns + j] >= table[i * columns + j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return map;
}

/**
 * Projects one ayah's per-word ranges onto the V30 words of the same ayah.
 *
 * Throws when the two editions do not carry the same letters, so a corpus
 * update cannot silently move a colour onto the wrong letter.
 */
export function alignAyah(words21: readonly AhkamWord[], words30: readonly string[]): AhkamWord[] {
  const left = lettersOf(words21.map((word) => word.text));
  const right = lettersOf(words30);

  const identical =
    left.length === right.length && left.every((letter, index) => letter.base === right[index].base);
  const map = identical ? left.map((_, index) => index) : align(left, right);

  const unmatched = map.findIndex((target) => target < 0);
  if (unmatched >= 0) {
    throw new Error(
      `warsh v30: letters differ at letter ${unmatched} (${String.fromCodePoint(left[unmatched].base)} against ${String.fromCodePoint(right[0]?.base ?? 0x20)})`,
    );
  }

  // Global letter index of every word, to group projected letters by owner.
  const wordOf = right.map((letter) => letter.word);
  const out: AhkamWord[] = words30.map((text) => ({ text, ranges: [] }));

  // Which V21 word owns each global letter index, for range bookkeeping.
  const widest = words21.map((word) => Array.from(word.text).length);

  for (const [wordIndex, word] of words21.entries()) {
    for (const [start, end, rule] of word.ranges) {
      const covered = cover(left, wordIndex, start, end);

      let current = -1;
      let from = 0;
      let to = 0;
      const flush = () => {
        if (current >= 0) out[current].ranges.push([from, to, rule]);
      };
      for (const letter of covered) {
        const target = map[letter];
        const owner = wordOf[target];
        const offset = right[target].offset;
        const span = spanEnd(words30[owner], offset, widest);
        if (owner !== current) {
          flush();
          current = owner;
          from = offset;
          to = span;
        } else {
          to = Math.max(to, span);
        }
      }
      flush();
    }
  }

  return out;
}

/**
 * The letters a range covers. A range that holds only marks (a shadda, a waqf
 * sign) still belongs to the letter it hangs on, so a letter is covered when
 * its cluster overlaps the range rather than when its own offset does.
 */
function cover(left: readonly Letter[], wordIndex: number, start: number, end: number): number[] {
  const offsets: number[] = [];
  for (let letter = 0; letter < left.length; letter++) {
    if (left[letter].word === wordIndex) offsets.push(letter);
  }
  const covered = offsets.filter((letter) => left[letter].offset < end && letterSpanEnd(left, [letter]) > start);
  return covered;
}

/** End of a letter's cluster inside its own word. */
function letterSpanEnd(left: readonly Letter[], [letter]: [number]): number {
  const next = left.findIndex((candidate, index) => index > letter && candidate.word === left[letter].word);
  return next < 0 ? Number.MAX_SAFE_INTEGER : left[next].offset;
}

/** End offset of the letter starting at `offset`: the next base letter, or the word. */
function spanEnd(text: string, offset: number, _widths: readonly number[]): number {
  const characters = Array.from(text);
  for (let index = offset + 1; index < characters.length; index++) {
    if (baseLetter(characters[index].codePointAt(0)!) !== null) return index;
  }
  return characters.length;
}
