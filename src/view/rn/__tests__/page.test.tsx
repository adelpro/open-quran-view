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
});
