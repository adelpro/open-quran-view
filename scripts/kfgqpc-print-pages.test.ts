import { expect, it } from "vitest";
import { parseKfgqpcDocx } from "./kfgqpc-docx";
import { toPrintPages } from "./kfgqpc-print-pages";

const XML = [
  '<w:p><w:jc w:val="center"/><w:t>سُورَةُ الفَاتِحَةِ</w:t></w:p>',
  '<w:p><w:jc w:val="center"/><w:t>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</w:t></w:p>',
  "<w:p><w:t>الْحَمْدُ لِلَّهِ</w:t><w:t>\u06DD\u0661</w:t></w:p>",
].join("");

it("turns parsed lines into page records", () => {
  const { pages, totals } = toPrintPages(parseKfgqpcDocx(XML));

  expect(totals).toEqual({
    pages: 1,
    lines: 3,
    textLines: 1,
    headers: 1,
    bismillah: 1,
    words: 2,
    ayahs: 1,
  });

  const page = pages[0];
  expect(page.pageNumber).toBe(1);
  expect(page.lines.map((line) => line.lineType)).toEqual([
    "header",
    "bismillah",
    "text",
  ]);
  expect(page.lines[0]).toMatchObject({ surahNumber: 1, isCentered: true });

  const text = page.lines[2];
  expect(text.words.map((word) => word.charType)).toEqual([
    "word",
    "word",
    "end",
  ]);
  expect(text.words[0]).toMatchObject({ surah: 1, verse: 1, position: 1 });
  expect(text.words[1]).toMatchObject({ surah: 1, verse: 1, position: 2 });
  expect(text.metadata).toMatchObject({ chapterId: 1, verseKey: "1:1" });
});
