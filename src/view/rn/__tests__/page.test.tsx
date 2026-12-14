import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { Page } from "../page";
import type { LineLayout, PageLayout, WordLayout } from "../../../core";

// Minimal fixtures: one text line with two words, no header/bismillah.
const word = (overrides: Partial<WordLayout>): WordLayout => ({
  id: 1,
  position: 1,
  text: "بِسْمِ",
  code_v2: undefined,
  pageNumber: 1,
  charType: "word",
  surah: 1,
  verse: 1,
  x: 0,
  y: 0,
  width: 50,
  height: 20,
  ...overrides,
});

const line = (overrides: Partial<LineLayout>): LineLayout => ({
  lineNumber: 1,
  x: 0,
  width: 100,
  y: 0,
  height: 20,
  words: [],
  isCentered: false,
  lineType: "text",
  ...overrides,
});

const pageLayout: PageLayout = {
  pageNumber: 1,
  lines: [
    line({
      lineNumber: 1,
      words: [
        word({ id: 1, x: 0, y: 0, text: "بِسْمِ" }),
        word({ id: 2, x: 60, y: 0, text: "ٱللَّهِ" }),
      ],
    }),
  ],
  metrics: {
    pageWidth: 400,
    pageHeight: 600,
    lineHeight: 20,
    baselineOffset: 10,
    pagePadding: { top: 0, bottom: 0, left: 0, right: 0 },
  },
};

describe("Page", () => {
  it("renders the line's words in one shaped line", () => {
    const { container } = render(
      <Page
        layout={pageLayout}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={null}
      />,
    );
    expect(container.textContent).toContain("بِسْمِ");
    expect(container.textContent).toContain("ٱللَّهِ");
  });

  it("invokes onWordPress with the word's data on tap", () => {
    const onWordPress = vi.fn();
    const { getByText } = render(
      <Page
        layout={pageLayout}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={null}
        onWordPress={onWordPress}
      />,
    );
    fireEvent.click(getByText("بِسْمِ"));
    expect(onWordPress).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        surahNumber: 1,
        ayahNumber: 1,
        text: "بِسْمِ",
      }),
    );
  });

  it("highlights the word that was tapped when its position restarts on a later line", () => {
    // An ayah that continues onto the next line: the pack restarts
    // Word.position at 1 there, so the tap payload carries position 1 and the
    // highlight has to reach the word on line 2, not line 1's first word.
    const tapped = word({
      id: 4,
      position: 1,
      surah: 2,
      verse: 6,
      text: "قُلْ",
    });
    const { getByText } = render(
      <Page
        layout={{
          ...pageLayout,
          lines: [
            line({
              lineNumber: 1,
              words: [
                word({
                  id: 1,
                  position: 1,
                  surah: 2,
                  verse: 6,
                  text: "أَلَم",
                }),
                word({
                  id: 2,
                  position: 2,
                  surah: 2,
                  verse: 6,
                  text: "نَصْل",
                }),
              ],
            }),
            line({ lineNumber: 2, y: 20, words: [tapped] }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
        highlightedWords={[{ surah: 2, verse: 6, position: 1 }]}
      />,
    );

    expect(getByText("قُلْ").style.backgroundColor).toBeTruthy();
  });

  it("draws the ayah number in the requested numbering system", () => {
    const marker = word({ id: 9, charType: "end", verse: 3, text: "" });
    const { container } = render(
      <Page
        layout={{
          ...pageLayout,
          lines: [line({ lineNumber: 1, words: [marker] })],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={null}
        numberingSystem="arab"
      />,
    );
    expect(container.textContent).toContain("٣");
    expect(container.textContent).not.toContain("\uFD3E");
    expect(container.textContent).not.toContain("\uFD3F");
  });

  it("renders justified ayah-end markers without U+FD3E/U+FD3F padding", () => {
    const marker = word({ id: 9, charType: "end", verse: 12, text: "" });
    const { container } = render(
      <Page
        layout={{
          ...pageLayout,
          pageNumber: 3,
          lines: [
            line({
              lineNumber: 1,
              words: [word({ id: 1, text: "بِسْمِ" }), marker],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
        numberingSystem="arab"
      />,
    );
    expect(container.textContent).toContain("١٢");
    expect(container.textContent).not.toContain("\uFD3E");
    expect(container.textContent).not.toContain("\uFD3F");
  });

  it("spreads a text line's words across its line box", () => {
    // Page 3 is a normal body page; pages 1-2 and 602-604 centre every line.
    const { container } = render(
      <Page
        layout={{ ...pageLayout, pageNumber: 3 }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
      />,
    );
    const row = container.querySelector<HTMLElement>(
      '[style*="space-between"]',
    );
    expect(row).not.toBeNull();
    // Each word is its own run, so the gaps between them are what stretch.
    expect(row?.querySelectorAll("span")).toHaveLength(2);
  });

  it("leaves a centred line at its natural width", () => {
    const { container } = render(
      <Page
        layout={{
          ...pageLayout,
          lines: [
            line({
              lineNumber: 1,
              isCentered: true,
              words: [
                word({ id: 1, text: "بِسْمِ" }),
                word({ id: 2, x: 60, text: "ٱللَّهِ" }),
              ],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
      />,
    );
    expect(container.querySelector('[style*="space-between"]')).toBeNull();
    expect(container.textContent).toContain("بِسْمِ");
  });

  it("draws ahkam words in plain ink when ahkam is off", () => {
    const { getByText } = render(
      <Page
        layout={{
          ...pageLayout,
          pageNumber: 3,
          lines: [
            line({
              lineNumber: 1,
              words: [
                word({
                  id: 5,
                  text: "ٱلرَّحِيمِ",
                  tajweed: [[0, 5, "ghunnah"]] as const,
                }),
                word({ id: 6, x: 60, text: "رَحِيمٌ" }),
              ],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
        ahkam={false}
      />,
    );
    // Opting out keeps the ahkam edition in the same ink as the plain one.
    expect(getByText("ٱلرَّحِيمِ").style.color).toBe(
      getByText("رَحِيمٌ").style.color,
    );
  });

  it("highlights the word matching selectedWordId", () => {
    const { getByText } = render(
      <Page
        layout={pageLayout}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={2}
      />,
    );
    expect(getByText("ٱللَّهِ").style.backgroundColor).toBeTruthy();
  });

  it("draws an ayah marker in ink even with ahkam on", () => {
    // Requirement: the marker face carries no ahkam ranges, and colouring the
    // marker text would tint the verse number instead of the letters.
    const { getByText } = render(
      <Page
        layout={{
          ...pageLayout,
          lines: [
            line({
              lineNumber: 1,
              words: [
                word({
                  id: 9,
                  position: 3,
                  charType: "end",
                  verse: 12,
                  text: "٣",
                  tajweed: [[0, 1, "madd_2"]],
                }),
              ],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
        numberingSystem="arab"
      />,
    );

    // jsdom normalises the hex ink; the madd_2 ahkam colour would be
    // rgb(11, 128, 67).
    expect(getByText("١٢").style.color).toBe("rgb(37, 49, 61)");
  });

  it("highlights all words of highlightedVerse and leaves other verses unhighlighted", () => {
    const { getByText } = render(
      <Page
        layout={{
          ...pageLayout,
          pageNumber: 3,
          lines: [
            line({
              lineNumber: 1,
              words: [
                word({ id: 1, surah: 1, verse: 1, position: 1, text: "بِسْمِ" }),
                word({ id: 2, surah: 1, verse: 2, position: 1, text: "ٱلْحَمْدُ" }),
              ],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
        highlightedVerse={{ surah: 1, verse: 2 }}
        verseHighlightColor="rgba(30, 82, 67, 0.2)"
      />,
    );
    expect(getByText("ٱلْحَمْدُ").style.backgroundColor).toBe(
      "rgba(30, 82, 67, 0.2)",
    );
    expect(getByText("بِسْمِ").style.backgroundColor).toBeFalsy();
  });

  it("highlights highlightedWords over highlightedVerse", () => {
    const { getByText } = render(
      <Page
        layout={{
          ...pageLayout,
          pageNumber: 3,
          lines: [
            line({
              lineNumber: 1,
              words: [
                word({ id: 1, surah: 1, verse: 2, position: 1, text: "ٱلْحَمْدُ" }),
                word({ id: 2, surah: 1, verse: 2, position: 2, text: "لِلَّهِ" }),
              ],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        theme="light"
        selectedWordId={null}
        highlightedVerse={{ surah: 1, verse: 2 }}
        verseHighlightColor="rgba(135, 206, 250, 0.25)"
        highlightedWords={[{ surah: 1, verse: 2, position: 2 }]}
        wordHighlightColor="rgba(255, 215, 0, 0.5)"
      />,
    );
    expect(getByText("ٱلْحَمْدُ").style.backgroundColor).toBe(
      "rgba(135, 206, 250, 0.25)",
    );
    expect(getByText("لِلَّهِ").style.backgroundColor).toBe(
      "rgba(255, 215, 0, 0.5)",
    );
  });

  it("renders the pack basmala words instead of the ligature", () => {
    const { container } = render(
      <Page
        layout={{
          ...pageLayout,
          lines: [
            line({ lineNumber: 2, lineType: "bismillah", isCentered: true }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={null}
        bismillahWords={[
          word({ id: -1, position: 1, text: "بِسْمِ" }),
          word({ id: -2, position: 2, text: "ٱللَّهِ" }),
        ]}
      />,
    );
    expect(container.textContent).toContain("بِسْمِ");
    expect(container.textContent).toContain("ٱللَّهِ");
    expect(container.textContent).not.toContain("﷽");
  });

  it("invokes onWordLongPress with WordClickedData and omits onPress when onWordPress is undefined", () => {
    const onWordLongPress = vi.fn();
    const { getByText } = render(
      <Page
        layout={pageLayout}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={null}
        onWordLongPress={onWordLongPress}
      />,
    );
    const wordEl = getByText("بِسْمِ");
    expect(wordEl.onclick).toBeNull();
    fireEvent.contextMenu(wordEl);
    expect(onWordLongPress).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        surahNumber: 1,
        ayahNumber: 1,
        position: 1,
        text: "بِسْمِ",
      }),
    );
  });

  it("highlights only the word matching WordLocation.id when two words share position 1 in an ayah", () => {
    const { getByText } = render(
      <Page
        layout={{
          ...pageLayout,
          pageNumber: 3,
          lines: [
            line({
              lineNumber: 1,
              words: [
                word({ id: 10, surah: 2, verse: 6, position: 1, text: "إِنَّ" }),
              ],
            }),
            line({
              lineNumber: 2,
              words: [
                word({ id: 14, surah: 2, verse: 6, position: 1, text: "قُلْ" }),
              ],
            }),
          ],
        }}
        mushafLayout="hafs-tanzil-unicode"
        fontSize={16}
        selectedWordId={null}
        highlightedWords={[{ surah: 2, verse: 6, position: 1, id: 14 }]}
        wordHighlightColor="rgba(255, 215, 0, 0.5)"
      />,
    );
    expect(getByText("إِنَّ").style.backgroundColor).toBeFalsy();
    expect(getByText("قُلْ").style.backgroundColor).toBe(
      "rgba(255, 215, 0, 0.5)",
    );
  });
});
