/**
 * Converts a parsed King Fahd DOCX into the page records a text pack stores.
 *
 * This is the DOCX-only path: every character comes from the printed page, so
 * there is no second text source to merge (unlike the Hafs builder, which
 * takes the grid here and the spelling from Tanzil). Ahkam are not part of
 * this conversion; an edition either ships them or does not.
 */
import type { KfgqpcDocx } from "./kfgqpc-docx";
import type { Line, Page, Word } from "../src/core/types";

export type PrintPagesTotals = {
  pages: number;
  lines: number;
  textLines: number;
  headers: number;
  bismillah: number;
  words: number;
  ayahs: number;
};

export function toPrintPages(docx: KfgqpcDocx): {
  pages: Page[];
  totals: PrintPagesTotals;
} {
  const pages: Page[] = [];
  let wordId = 0;
  let verseId = 0;
  let lines = 0;
  let textLines = 0;
  let headers = 0;
  let bismillah = 0;
  let words = 0;
  let ayahs = 0;

  for (const page of docx.pages) {
    const outLines: Line[] = [];
    let lineNumber = 0;
    for (const line of page.lines) {
      if (line.kind === "empty") continue;
      lineNumber++;
      lines++;

      if (line.kind === "header") {
        headers++;
        const chapterId = line.surah ?? 0;
        outLines.push({
          lineNumber,
          words: [],
          isCentered: true,
          lineType: "header",
          metadata: { chapterId },
          surahNumber: chapterId,
        });
        continue;
      }

      if (line.kind === "bismillah") {
        bismillah++;
        outLines.push({
          lineNumber,
          words: [],
          isCentered: true,
          lineType: "bismillah",
          metadata: { chapterId: line.surah ?? 1 },
        });
        continue;
      }

      textLines++;
      const outWords: Word[] = [];
      for (const word of line.words) {
        if (word.kind === "end") {
          verseId++;
          ayahs++;
          outWords.push({
            id: ++wordId,
            position: 0,
            text: word.text,
            pageNumber: page.page,
            charType: "end",
            surah: word.surah,
            verse: word.ayah,
          });
          continue;
        }
        const position =
          outWords.filter(
            (entry) => entry.charType === "word" && entry.verse === word.ayah,
          ).length + 1;
        outWords.push({
          id: ++wordId,
          position,
          text: word.text,
          pageNumber: page.page,
          charType: "word",
          surah: word.surah,
          verse: word.ayah,
        });
        words++;
      }

      const last = [...outWords].reverse().find((word) => word.charType === "word");
      outLines.push({
        lineNumber,
        words: outWords,
        isCentered: false,
        lineType: "text",
        metadata: last
          ? {
              verseId,
              verseKey: `${last.surah}:${last.verse}`,
              chapterId: last.surah,
            }
          : {},
      });
    }
    pages.push({ pageNumber: page.page, lines: outLines });
  }

  return {
    pages,
    totals: {
      pages: pages.length,
      lines,
      textLines,
      headers,
      bismillah,
      words,
      ayahs,
    },
  };
}
