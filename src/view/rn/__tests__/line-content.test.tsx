import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";

const layoutCallbacks = vi.hoisted(
  () => new Map<string, (event: { nativeEvent: { layout: { x: number; y: number; width: number; height: number } } }) => void>(),
);

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
  View: ({
    children,
    testID,
    pointerEvents,
    style,
  }: {
    children?: React.ReactNode;
    testID?: string;
    pointerEvents?: string;
    style?: Record<string, unknown>;
  }) =>
    React.createElement(
      "div",
      {
        "data-testid": testID ?? "view",
        "data-pointer-events": pointerEvents,
        style,
      },
      children,
    ),
  Text: ({
    children,
    onLayout,
    onPress,
    style,
  }: {
    children?: React.ReactNode;
    onLayout?: (event: { nativeEvent: { layout: { x: number; y: number; width: number; height: number } } }) => void;
    onPress?: () => void;
    style?: Record<string, unknown> | Array<Record<string, unknown> | null | undefined>;
  }) => {
    const label = typeof children === "string" ? children : undefined;
    if (label && onLayout) {
      layoutCallbacks.set(label, onLayout);
    }
    const flatStyle = Array.isArray(style)
      ? Object.assign({}, ...style.filter(Boolean))
      : (style ?? {});
    return React.createElement(
      "span",
      {
        "data-testid": label ? `word-${label}` : "verse-group",
        "data-has-on-layout": String(Boolean(onLayout)),
        "data-bg": String(flatStyle.backgroundColor ?? ""),
        "data-color": String(flatStyle.color ?? ""),
        "data-border-bottom": String(flatStyle.borderBottomWidth ?? ""),
        onClick: onPress,
      },
      children,
    );
  },
}));

import type { Word } from "../../../core";
import { LineContent, WordRow } from "../line-content";

const makeWord = (id: number, surah: number, verse: number, text: string): Word =>
  ({
    id,
    surah,
    verse,
    position: id,
    text,
    pageNumber: 1,
    charType: "word",
  }) as Word;

afterEach(() => {
  cleanup();
  layoutCallbacks.clear();
});

describe("LineContent contiguous verse highlight", () => {
  it("wraps consecutive matching words and separating spaces in one background Text", () => {
    const words = [
      makeWord(1, 1, 1, "بِسْمِ"),
      makeWord(2, 1, 1, "اللَّهِ"),
      makeWord(3, 1, 2, "الْحَمْدُ"),
    ];
    const { getByTestId } = render(
      <LineContent
        words={words}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        highlightedVerse={{ surah: 1, verse: 1 }}
        verseHighlightColor="rgba(0, 128, 0, 0.2)"
      />,
    );

    const group = getByTestId("verse-group");
    expect(group.getAttribute("data-bg")).toBe("rgba(0, 128, 0, 0.2)");
    expect(group.textContent).toBe("بِسْمِ اللَّهِ");

    // Inner words must not double-tint their own background.
    expect(getByTestId("word-بِسْمِ").getAttribute("data-bg")).toBe("");
    expect(getByTestId("word-اللَّهِ").getAttribute("data-bg")).toBe("");
    expect(getByTestId("word-الْحَمْدُ").getAttribute("data-bg")).toBe("");
  });
});

describe("WordRow contiguous verse highlight", () => {
  it("omits per-word onLayout when non-interactive (MeasureLines)", () => {
    const words = [makeWord(1, 2, 1, "الم"), makeWord(2, 2, 2, "ذَٰلِكَ")];
    const { getByTestId } = render(
      <WordRow
        words={words}
        mushafLayout="hafs-tanzil-unicode"
        interactive={false}
        highlightedVerse={{ surah: 2, verse: 1 }}
      />,
    );

    expect(getByTestId("word-الم").getAttribute("data-has-on-layout")).toBe("false");
    expect(getByTestId("word-ذَٰلِكَ").getAttribute("data-has-on-layout")).toBe("false");
    expect(layoutCallbacks.size).toBe(0);
  });

  it("tracks word layouts while unhighlighted and paints merged backdrops when activated", () => {
    const words = [
      makeWord(1, 2, 2, "ذَٰلِكَ"),
      makeWord(2, 2, 2, "الْكِتَابُ"),
      makeWord(3, 2, 3, "الَّذِينَ"),
      makeWord(4, 2, 2, "لَا"),
    ];

    const { rerender, queryAllByTestId } = render(
      <WordRow
        words={words}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        highlightedVerse={null}
        verseHighlightColor="rgba(0, 128, 0, 0.25)"
      />,
    );

    // Record layouts while highlightedVerse is null (no backdrop yet).
    act(() => {
      layoutCallbacks.get("ذَٰلِكَ")?.({
        nativeEvent: { layout: { x: 200, y: 10, width: 40, height: 24 } },
      });
      layoutCallbacks.get("الْكِتَابُ")?.({
        nativeEvent: { layout: { x: 120, y: 10, width: 55, height: 24 } },
      });
      layoutCallbacks.get("الَّذِينَ")?.({
        nativeEvent: { layout: { x: 60, y: 10, width: 45, height: 24 } },
      });
      layoutCallbacks.get("لَا")?.({
        nativeEvent: { layout: { x: 10, y: 10, width: 25, height: 24 } },
      });
    });
    expect(queryAllByTestId("mushaf-verse-highlight")).toHaveLength(0);

    // Activate verse highlight without firing onLayout again: must immediately
    // paint two spans (words 1+2 merged across the 175..200 gap, word 4 alone).
    rerender(
      <WordRow
        words={words}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        highlightedVerse={{ surah: 2, verse: 2 }}
        verseHighlightColor="rgba(0, 128, 0, 0.25)"
      />,
    );

    const spans = queryAllByTestId("mushaf-verse-highlight");
    expect(spans).toHaveLength(2);
    expect(spans[0].style.left).toBe("120px");
    expect(spans[0].style.width).toBe("120px");
    expect(spans[0].style.backgroundColor).toBe("rgba(0, 128, 0, 0.25)");
    expect(spans[1].style.left).toBe("10px");
    expect(spans[1].style.width).toBe("25px");
  });

  it("paints range highlight underneath single verse highlight in WordRow", () => {
    const words = [
      makeWord(1, 2, 1, "الم"),
      makeWord(2, 2, 2, "ذَٰلِكَ"),
      makeWord(3, 2, 3, "الَّذِينَ"),
    ];
    const { queryAllByTestId } = render(
      <WordRow
        words={words}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        highlightedVerseRange={{
          from: { surah: 2, verse: 1 },
          to: { surah: 2, verse: 3 },
        }}
        highlightedVerse={{ surah: 2, verse: 2 }}
        rangeHighlightColor="rgba(0, 200, 100, 0.2)"
        verseHighlightColor="rgba(135, 206, 250, 0.25)"
      />,
    );

    act(() => {
      layoutCallbacks.get("الم")?.({
        nativeEvent: { layout: { x: 200, y: 10, width: 30, height: 24 } },
      });
      layoutCallbacks.get("ذَٰلِكَ")?.({
        nativeEvent: { layout: { x: 120, y: 10, width: 50, height: 24 } },
      });
      layoutCallbacks.get("الَّذِينَ")?.({
        nativeEvent: { layout: { x: 40, y: 10, width: 50, height: 24 } },
      });
    });

    const rangeSpans = queryAllByTestId("mushaf-range-highlight");
    const verseSpans = queryAllByTestId("mushaf-verse-highlight");
    expect(rangeSpans).toHaveLength(1);
    expect(rangeSpans[0].style.left).toBe("40px");
    expect(rangeSpans[0].style.width).toBe("190px");
    expect(rangeSpans[0].style.backgroundColor).toBe("rgba(0, 200, 100, 0.2)");
    expect(verseSpans).toHaveLength(1);
    expect(verseSpans[0].style.left).toBe("120px");
    expect(verseSpans[0].style.width).toBe("50px");
  });

  it("masks hidden words in WordRow with transparent ink, keeps press active, and respects reveals", () => {
    const onWordPress = vi.fn();
    const words = [
      { ...makeWord(1, 2, 1, "الم"), tajweed: [[0, 1, "madd"]] as const },
      { ...makeWord(2, 2, 1, "١"), charType: "end" as const },
      makeWord(3, 2, 2, "ذَٰلِكَ"),
    ];
    const { getByTestId, rerender } = render(
      <WordRow
        words={words}
        lineNumber={2}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        hidden="page"
        maskStyle="underline"
        numberingSystem="latn"
        onWordPress={onWordPress}
      />,
    );

    const hiddenWord = getByTestId("word-الم");
    expect(hiddenWord.getAttribute("data-color")).toBe("transparent");
    expect(hiddenWord.getAttribute("data-border-bottom")).toBe("1.5");
    hiddenWord.click();
    expect(onWordPress).toHaveBeenCalledTimes(1);

    // Ayah marker stays visible by default
    expect(getByTestId("word-1").getAttribute("data-color")).not.toBe("transparent");

    // Reveal word 1
    rerender(
      <WordRow
        words={words}
        lineNumber={2}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        hidden="page"
        maskStyle="blur"
        numberingSystem="latn"
        revealedWords={[{ surah: 2, verse: 1, position: 1, id: 1 }]}
        hideAyahMarkers
      />,
    );
    expect(getByTestId("word-الم").getAttribute("data-color")).not.toBe("transparent");
    expect(getByTestId("word-1").getAttribute("data-color")).toBe("transparent");
    expect(getByTestId("word-ذَٰلِكَ").getAttribute("data-color")).toBe("transparent");
    expect(getByTestId("word-ذَٰلِكَ").getAttribute("data-bg")).toContain("rgba");
  });
});

describe("LineContent range highlight", () => {
  it("wraps range words and nests single verse highlight inside", () => {
    const words = [
      makeWord(1, 1, 1, "بِسْمِ"),
      makeWord(2, 1, 2, "الْحَمْدُ"),
      makeWord(3, 1, 3, "الرَّحْمَٰنِ"),
    ];
    const { getAllByTestId } = render(
      <LineContent
        words={words}
        mushafLayout="hafs-tanzil-unicode"
        interactive
        highlightedVerseRange={{
          from: { surah: 1, verse: 1 },
          to: { surah: 1, verse: 2 },
        }}
        highlightedVerse={{ surah: 1, verse: 2 }}
        rangeHighlightColor="rgba(0, 200, 100, 0.2)"
        verseHighlightColor="rgba(0, 128, 0, 0.3)"
      />,
    );

    const groups = getAllByTestId("verse-group");
    expect(groups.some((g) => g.getAttribute("data-bg") === "rgba(0, 200, 100, 0.2)")).toBe(true);
    expect(groups.some((g) => g.getAttribute("data-bg") === "rgba(0, 128, 0, 0.3)")).toBe(true);
  });
});
