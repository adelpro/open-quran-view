/**
 * Turns one `/verses/by_page/{page}` response into a page pack `Page`.
 *
 * The API returns whole verses, each word carrying its own `page_number` and
 * `line_number`; a page is the subset of those words whose `page_number`
 * matches, grouped by line. Surah header and basmala lines carry no words, so
 * they are inferred from where a surah's first word lands:
 *
 *   - page line `startLine - 2` is the surah header, `startLine - 1` the
 *     basmala;
 *   - surahs 1 and 9 open without a basmala line.
 *
 * Word text is supplied by the caller because each pack reads a different
 * field (`text` for the QCF packs, the parsed `text_uthmani_tajweed` for the
 * tajweed pack).
 */
import type { Line, Page } from "../src/core/types";
import type { QfApiWord, QfPageResponse } from "./qf-api";

export type ResolvedWordText = {
  text: string;
  codeV2?: string;
};

export type WordTextResolver = (word: QfApiWord) => ResolvedWordText;

/**
 * Header and basmala lines carry no verse, so they only record the chapter.
 * The committed packs already look like this; `LineMetadata` overstates what
 * every line has.
 */
const centredLine = (
  lineNumber: number,
  lineType: "header" | "bismillah",
  chapterId: number,
  surahNumber?: number,
): Line =>
  ({
    lineNumber,
    words: [],
    isCentered: true,
    lineType,
    metadata: { chapterId } as Line["metadata"],
    ...(surahNumber === undefined ? {} : { surahNumber }),
  }) as Line;

export function transformPageData(
  apiResponse: QfPageResponse,
  pageNumber: number,
  resolveText: WordTextResolver,
): Line[] {
  const linesMap: Record<number, Line> = {};
  const surahStarts: { chapterId: number; startLine: number }[] = [];
  const processedVerses = new Set<string>();
  let chapterId = 0;

  apiResponse.verses.forEach((verse) => {
    const verseKey = verse.verse_key;
    const [surahNum, verseNum] = verseKey.split(":").map(Number);
    chapterId = surahNum;

    if (!processedVerses.has(verseKey)) {
      processedVerses.add(verseKey);
      let minLine = 999;
      const wordsOnPage = verse.words.filter(
        (word) => word.page_number === pageNumber,
      );
      if (wordsOnPage.length > 0) {
        wordsOnPage.forEach((word) => {
          if (word.line_number < minLine) minLine = word.line_number;
        });
        if (minLine !== 999) {
          surahStarts.push({ chapterId, startLine: minLine });
        }
      }
    }
    processedVerses.add(verse.verse_key);

    verse.words.forEach((word) => {
      if (word.page_number !== pageNumber) return;

      const lineNum = word.line_number;

      if (!linesMap[lineNum]) {
        linesMap[lineNum] = {
          lineNumber: lineNum,
          words: [],
          isCentered: false,
          lineType: "text",
          metadata: {
            verseId: verse.id,
            verseKey: verse.verse_key,
            chapterId: verse.chapter_id || chapterId,
          },
        };
      }

      const { text, codeV2 } = resolveText(word);
      linesMap[lineNum].words.push({
        id: word.id,
        position: word.position,
        text,
        ...(codeV2 ? { code_v2: codeV2 } : {}),
        pageNumber: word.page_number,
        charType: word.char_type_name as Line["words"][number]["charType"],
        surah: chapterId,
        verse: verseNum,
      });
    });
  });

  surahStarts.forEach(({ chapterId: cid, startLine }) => {
    if (cid === 1 || cid === 9) {
      const headerLine = startLine - 1;
      if (headerLine > 0 && !linesMap[headerLine]) {
        linesMap[headerLine] = centredLine(headerLine, "header", cid, cid);
      }
    } else {
      const bismillahLine = startLine - 1;
      const headerLine = startLine - 2;

      if (bismillahLine > 0 && !linesMap[bismillahLine]) {
        linesMap[bismillahLine] = centredLine(bismillahLine, "bismillah", cid);
      }
      if (headerLine > 0 && !linesMap[headerLine]) {
        linesMap[headerLine] = centredLine(headerLine, "header", cid, cid);
      }
    }
  });

  return Object.values(linesMap).sort((a, b) => a.lineNumber - b.lineNumber);
}

/** Builds a `Page`, keeping the vertical centring the first two pages need. */
export function buildPage(
  apiResponse: QfPageResponse,
  pageNumber: number,
  resolveText: WordTextResolver,
): Page {
  const page: Page = {
    pageNumber,
    lines: transformPageData(apiResponse, pageNumber, resolveText),
  };
  if (pageNumber === 1 || pageNumber === 2) {
    page.isVerticallyCentered = true;
  }
  return page;
}
