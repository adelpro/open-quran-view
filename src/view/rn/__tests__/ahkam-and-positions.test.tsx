import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Page } from "../page";
import { firstVerseLocation } from "../../../core/lookup-shared";
import type { LineLayout, PageLayout, Word, WordLayout } from "../../../core";

const word = (overrides: Partial<Word>): Word => ({
  id: 1,
  position: 1,
  text: "كلمة",
  pageNumber: 2,
  charType: "word",
  surah: 2,
  verse: 1,
  ...overrides,
});

describe("firstVerseLocation", () => {
  it("reads the verse from the first real word, not the line's closing verseKey", () => {
    const location = firstVerseLocation({
      pageNumber: 2,
      lines: [
        {
          lineNumber: 3,
          lineType: "text",
          metadata: { verseKey: "2:2" },
          words: [word({ verse: 1, position: 1 }), word({ verse: 2, position: 1 })],
        },
      ],
    } as never);
    expect(location).toMatchObject({ surah: 2, verse: 1, wordPosition: 1 });
  });
});

const wordLayout = (overrides: Partial<WordLayout>): WordLayout => ({
  ...word({}),
  x: 0,
  y: 0,
  width: 50,
  height: 20,
  ...overrides,
});

const line = (words: WordLayout[]): LineLayout => ({
  lineNumber: 1,
  x: 0,
  width: 100,
  y: 0,
  height: 20,
  words,
  isCentered: false,
  lineType: "text",
});

const pageOf = (words: WordLayout[]): PageLayout => ({
  pageNumber: 2,
  lines: [line(words)],
  metrics: {
    pageWidth: 400,
    pageHeight: 600,
    lineHeight: 20,
    baselineOffset: 10,
    pagePadding: { top: 0, bottom: 0, left: 0, right: 0 },
  },
});

describe("ahkam colouring", () => {
  const tajweedWord = wordLayout({
    id: 10,
    text: "مِنْهُمْ",
    tajweed: [[2, 4, "ikhfa"]],
  });

  it("colours ahkam words via wordAhkamColor without splitting the word run", () => {
    const { container, getByText } = render(
      <Page
        layout={pageOf([tajweedWord])}
        mushafLayout="hafs-tanzil-unicode"
        theme="light"
        fontSize={16}
        selectedWordId={null}
      />,
    );
    expect(getByText("مِنْهُمْ").style.color).toBe("rgb(132, 48, 206)");
    expect(container.textContent).toContain("مِنْهُمْ");
  });

  it("stays uncoloured when ahkam is switched off", () => {
    const { getByText } = render(
      <Page
        layout={pageOf([tajweedWord])}
        mushafLayout="hafs-tanzil-unicode"
        theme="light"
        fontSize={16}
        selectedWordId={null}
        ahkam={false}
      />,
    );
    expect(getByText("مِنْهُمْ").style.color).toBe("rgb(37, 49, 61)");
  });
});
