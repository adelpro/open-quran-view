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

  it("colours ahkam letters per run while keeping the word in one text node", () => {
    const { container } = render(
      <Page
        layout={pageOf([tajweedWord])}
        mushafLayout="hafs-tanzil-unicode"
        theme="light"
        fontSize={16}
        selectedWordId={null}
      />,
    );
    const spans = Array.from(container.querySelectorAll("span"));
    const colored = spans.filter(
      (span) => span.style.color === "rgb(132, 48, 206)",
    );
    expect(colored).toHaveLength(1);
    expect(colored[0].textContent?.replace(/\u200D/g, "")).toBe("نْ");
    expect(
      spans.some(
        (span) =>
          span.style.color === "rgb(37, 49, 61)" &&
          span.textContent?.replace(/\u200D/g, "") === "مِنْهُمْ",
      ),
    ).toBe(true);
    expect(container.textContent?.replace(/\u200D/g, "")).toContain(
      "مِنْهُمْ",
    );
  });

  it("separates multiple ahkam runs in one word", () => {
    const twoColorWord = wordLayout({
      id: 11,
      text: "بِسْمِ",
      tajweed: [
        [0, 2, "ghunnah"],
        [2, 4, "ikhfa"],
      ],
    });
    const { container } = render(
      <Page
        layout={pageOf([twoColorWord])}
        mushafLayout="hafs-tanzil-unicode"
        theme="light"
        fontSize={16}
        selectedWordId={null}
      />,
    );
    const colored = Array.from(container.querySelectorAll("span")).filter(
      (span) =>
        span.style.color !== "" &&
        span.style.color !== "rgb(37, 49, 61)",
    );
    expect(colored.map((span) => span.style.color)).toEqual([
      "rgb(30, 142, 62)",
      "rgb(132, 48, 206)",
    ]);
    expect(
      colored.map((span) => span.textContent?.replace(/\u200D/g, "")),
    ).toEqual(["بِ", "سْ"]);
    expect(container.textContent?.replace(/\u200D/g, "")).toContain("بِسْمِ");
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