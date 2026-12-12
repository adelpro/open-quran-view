/**
 * Parses a King Fahd mushaf DOCX into page, line and word coordinates.
 *
 * The document is WordprocessingML: `<w:br/>` ends a printed line,
 * `<w:br w:type="page"/>` ends a page, and `</w:p>` ends a paragraph, which is
 * where headers, basmala lines and the last line of a page live.
 *
 * A word is a space-separated run. `U+06DD` followed by Arabic-Indic digits is
 * the ayah-end marker: the digits are the ayah that just ended, so the text
 * before the first marker belongs to ayah 1 and the next word starts the next
 * ayah. No text is interpreted beyond that: this module produces coordinates,
 * not content.
 */

export interface KfgqpcWord {
  surah: number;
  ayah: number;
  ordinal: number;
  kind: "word" | "end";
  /** The printed characters for this word, or the ayah number for an end marker. */
  text: string;
}

export interface KfgqpcLine {
  kind: "header" | "bismillah" | "text" | "empty";
  words: KfgqpcWord[];
  /** The printed text of a header or basmala line. */
  text?: string;
  /**
   * The surah a header opens, or the surah a basmala belongs to. The parser
   * counts headers across the whole book, so a header at the top of a page
   * still knows its own number.
   */
  surah?: number;
}

export interface KfgqpcPage {
  page: number;
  lines: KfgqpcLine[];
}

export interface KfgqpcDocx {
  pages: KfgqpcPage[];
}

const BASMALA = ["بسم", "الله", "الرحمن", "الرحيم"];
const DIACRITICS =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u200C-\u200F]/g;

const letters = (value: string) =>
  value
    .replace(DIACRITICS, "")
    // Arabic Extended-B writes the hamzat wasl as one letter with its haraka
    // attached (U+0870..U+0882); fold it to a plain alef so a Warsh V30
    // headline or basmala reads the same as its V21 spelling.
    .replace(/[\u0870-\u0882]/gu, "\u0627")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\u0621-\u064A]/g, "");

const isBasmala = (text: string) => {
  const words = text.split(" ").filter(Boolean);
  return (
    words.length === 4 &&
    !text.includes("\u06DD") &&
    words.map(letters).join("") === BASMALA.join("")
  );
};

/**
 * Headers are centred paragraphs that name a surah. Two ayahs also begin with
 * the word «سورة» (9:64 and 24:1), so a text prefix alone is not enough: a
 * header carries no ayah marker and sits in a centred paragraph.
 */
const isHeader = (text: string, centered: boolean) =>
  centered && !text.includes("\u06DD") && !DIGITS_ONLY.test(text.trim()) &&
  letters(text).startsWith(letters("سورة"));

/**
 * Ayah markers differ by edition. The Hafs print writes U+06DD followed by the
 * number; the Warsh print writes the number alone, separated by a non-breaking
 * space. `digits` therefore treats a token that is all Arabic-Indic digits as
 * the end of the ayah.
 */
const MARKER = /\u06DD([\u0660-\u0669]+)/g;
const DIGITS_ONLY = /^[\u0660-\u0669]+$/;

export type AyahMarkerStyle = "06dd" | "digits";

export interface ParseOptions {
  markers?: AyahMarkerStyle;
}

const arabicNumber = (digits: string) =>
  Number(
    Array.from(digits)
      .map((d) => String(d.codePointAt(0)! - 0x0660))
      .join(""),
  );

export function parseKfgqpcDocx(
  xml: string,
  options: ParseOptions = {},
): KfgqpcDocx {
  const markerStyle: AyahMarkerStyle = options.markers ?? "06dd";
  const pages: KfgqpcPage[] = [{ page: 1, lines: [] }];

  let surah = 1;
  let headers = 0;
  let ayah = 1;
  let ordinal = 0;
  let buffer = "";
  let centered = false;
  let page = pages[0];

  const flushLine = () => {
    const text = buffer.replace(/\s+/g, " ").trim();
    buffer = "";
    if (!text) {
      page.lines.push({ kind: "empty", words: [] });
      return;
    }
    if (isHeader(text, centered)) {
      // The first header opens surah 1; each later header opens the next one.
      surah = ++headers;
      page.lines.push({ kind: "header", words: [], text, surah });
      ayah = 1;
      ordinal = 0;
      return;
    }
    if (isBasmala(text)) {
      page.lines.push({ kind: "bismillah", words: [], text, surah });
      return;
    }

    const words: KfgqpcWord[] = [];
    const pushWord = (value: string) => {
      // A token with no base letter is a waqf sign: the print hangs it on the
      // word before it, and counting it as a word would shift every ordinal.
      if (!letters(value)) {
        const previous = words[words.length - 1];
        if (previous && previous.kind === "word") previous.text += value;
        return;
      }
      words.push({ surah, ayah, ordinal: ++ordinal, kind: "word", text: value });
    };
    for (const token of text.split(/[ \u00A0]+/)) {
      if (markerStyle === "digits") {
        if (DIGITS_ONLY.test(token)) {
          words.push({ surah, ayah, ordinal: 0, kind: "end", text: token });
          ayah = arabicNumber(token) + 1;
          ordinal = 0;
          continue;
        }
        pushWord(token);
        continue;
      }
      let cursor = 0;
      MARKER.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = MARKER.exec(token))) {
        pushWord(token.slice(cursor, match.index).trim());
        words.push({ surah, ayah, ordinal: 0, kind: "end", text: match[1] });
        ayah = arabicNumber(match[1]) + 1;
        ordinal = 0;
        cursor = match.index + match[0].length;
      }
      pushWord(token.slice(cursor).trim());
    }
    page.lines.push({ kind: "text", words });
  };

  let index = 0;
  while (index < xml.length) {
    // `<w:tbl>` also starts with `<w:t`: require the tag to be `<w:t>` or
    // `<w:t ` so a table is not mistaken for a text run.
    if (xml.startsWith("<w:t>", index) || xml.startsWith("<w:t ", index)) {
      const close = xml.indexOf("</w:t>", index);
      if (close < 0) break;
      const gt = xml.indexOf(">", index);
      buffer += xml.slice(gt + 1, close);
      index = close + 6;
      continue;
    }
    if (xml.startsWith('<w:jc w:val="center"/>', index)) {
      centered = true;
      index += '<w:jc w:val="center"/>'.length;
      continue;
    }
    if (xml.startsWith('<w:br w:type="page"/>', index)) {
      flushLine();
      page = { page: pages.length + 1, lines: [] };
      pages.push(page);
      index += '<w:br w:type="page"/>'.length;
      continue;
    }
    if (xml.startsWith("<w:br/>", index)) {
      flushLine();
      index += "<w:br/>".length;
      continue;
    }
    if (xml.startsWith("</w:p>", index)) {
      flushLine();
      centered = false;
      index += "</w:p>".length;
      continue;
    }
    index += 1;
  }
  flushLine();

  for (const p of pages) {
    while (p.lines.length && p.lines[p.lines.length - 1].kind === "empty") p.lines.pop();
  }
  return { pages: pages.filter((p) => p.lines.length > 0) };
}
