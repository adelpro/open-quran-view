import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import Line from "../line";
import type {
  HiddenInput,
  LineLayout,
  MaskStyle,
  VerseRangeHighlight,
  VerseRef,
  WordClickedData,
  WordLayout,
  WordLocation,
} from "../../../core";
import type { OrnamentChoice, SurahNameFontId } from "../../../registry";

// A word whose ahkam ranges split it into three shaped runs: "ءَأَ" |
// "نذَ" (coloured) | "رْتَهُمْ". Splitting must not change the text.
const segWord: WordLayout = {
  id: 1,
  position: 1,
  text: "ءَأَنذَرْتَهُمْ",
  pageNumber: 3,
  charType: "word",
  surah: 2,
  verse: 6,
  x: 0,
  y: 0,
  width: 70,
  height: 24,
  tajweed: [[3, 6, "ikhfa"]],
};

const line: LineLayout = {
  lineNumber: 1,
  x: 0,
  y: 0,
  width: 400,
  height: 24,
  words: [segWord],
  isCentered: false,
  lineType: "text",
};

type RenderLineOptions = {
  fontVariant?: string;
  line?: LineLayout;
  surahNameFont?: SurahNameFontId;
  ornamentStyle?: OrnamentChoice;
  ahkam?: boolean;
  selectedWordId?: number | null;
  highlightedWords?: WordLocation[];
  highlightedVerse?: { surah: number; verse: number } | null;
  highlightedVerseRange?: VerseRangeHighlight | null;
  rangeHighlightColor?: string;
  hidden?: HiddenInput;
  revealedWords?: WordLocation[];
  revealedVerses?: VerseRef[];
  maskStyle?: MaskStyle;
  hideAyahMarkers?: boolean;
  hideHeaders?: boolean;
  onWordClick?: (word: WordClickedData) => void;
  onWordLongPress?: (word: WordClickedData) => void;
};

const baseLineProps = {
  isCenteredLine: false,
  theme: "light" as const,
  fontSizeSurahHeader: 30,
  fontSizeWord: 16,
  bismillahWords: [],
  mushafLayout: "hafs-tanzil-unicode" as const,
  lineHeight: 24,
  surahNumberToFontCode: (n: number) => `surah${String(n).padStart(3, "0")}`,
  getSurahFrameUrl: () => "",
  paddingLeft: 0,
  paddingRight: 0,
};

const lineProps = (options: string | RenderLineOptions = {}) => {
  const opts: RenderLineOptions =
    typeof options === "string" ? { fontVariant: options } : options;
  return {
    ...baseLineProps,
    line: opts.line ?? line,
    fontVariant: opts.fontVariant,
    surahNameFont: opts.surahNameFont,
    ornamentStyle: opts.ornamentStyle,
    ahkam: opts.ahkam,
    selectedWordId: opts.selectedWordId,
    highlightedWords: opts.highlightedWords,
    highlightedVerse: opts.highlightedVerse,
    highlightedVerseRange: opts.highlightedVerseRange,
    rangeHighlightColor: opts.rangeHighlightColor,
    hidden: opts.hidden,
    revealedWords: opts.revealedWords,
    revealedVerses: opts.revealedVerses,
    maskStyle: opts.maskStyle,
    hideAyahMarkers: opts.hideAyahMarkers,
    hideHeaders: opts.hideHeaders,
    onWordClick: opts.onWordClick,
    onWordLongPress: opts.onWordLongPress,
  };
};

const renderLine = (options: string | RenderLineOptions = {}) =>
  render(<Line {...lineProps(options)} />);

const headerLine: LineLayout = {
  ...line,
  lineType: "header",
  surahNumber: 2,
  words: [],
};

describe("Line word rendering", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("draws the fallback header in the selected face and code", () => {
    const { container } = renderLine({
      line: headerLine,
      ornamentStyle: "none",
      surahNameFont: "qul",
    });
    expect(container.textContent).toContain("surah-002");
    const styled = Array.from(container.querySelectorAll("span")).find((el) =>
      (el as HTMLElement).style.fontFamily.includes("SurahNameQul"),
    );
    expect(styled).toBeTruthy();
  });

  it("draws the surah header name in white on dark theme", () => {
    const { container } = render(
      <Line {...lineProps({ line: headerLine })} theme="dark" />,
    );
    const label = Array.from(container.querySelectorAll("span")).find(
      (el) => (el as HTMLElement).style.color === "rgb(255, 255, 255)",
    );
    expect(label).toBeTruthy();

    const fallback = render(
      <Line
        {...lineProps({ line: headerLine, ornamentStyle: "none" })}
        theme="dark"
      />,
    );
    const header = Array.from(
      fallback.container.querySelectorAll("span"),
    ).find(
      (el) => (el as HTMLElement).style.color === "rgb(255, 255, 255)",
    );
    expect(header).toBeTruthy();
  });

  it("draws with the requested face", () => {
    const { getByRole } = renderLine("amiri");
    const wrapper = getByRole("button").firstElementChild as HTMLElement;
    expect(wrapper.style.fontFamily).toContain("Amiri");
  });

  it("draws with the layout's face when none is requested", () => {
    const { getByRole } = renderLine();
    const wrapper = getByRole("button").firstElementChild as HTMLElement;
    expect(wrapper.style.fontFamily).toContain("Scheherazade New");
  });

  it("keeps the word's text intact when ahkam ranges split it", () => {
    const { getByRole } = renderLine();
    expect(getByRole("button").textContent).toBe(segWord.text);
  });

  it("keeps coloured runs in inline text flow, not flex items", () => {
    const { getByRole } = renderLine();
    const word = getByRole("button");
    const wrapper = word.firstElementChild as HTMLElement;
    expect(window.getComputedStyle(wrapper).display).not.toContain("flex");
    expect(wrapper.style.display).not.toContain("flex");
  });

  it("draws the ayah marker ornament with the configured digits", () => {
    const endWord: WordLayout = {
      id: 2,
      position: 0,
      text: "٧",
      pageNumber: 3,
      charType: "end",
      surah: 2,
      verse: 7,
      x: 0,
      y: 0,
      width: 16,
      height: 24,
    };
    const { container } = render(
      <Line
        line={{ ...line, words: [endWord] }}
        isCenteredLine={false}
        theme="light"
        fontSizeSurahHeader={30}
        fontSizeWord={16}
        bismillahWords={[]}
        mushafLayout="hafs-tanzil-unicode"
        lineHeight={24}
        surahNumberToFontCode={(n) => `surah${String(n).padStart(3, "0")}`}
        getSurahFrameUrl={() => ""}
        paddingLeft={0}
        paddingRight={0}
        numberingSystem="latn"
      />,
    );
    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0].getAttribute("src")).toMatch(/ayah-marker\.svg$/);
    expect(container.textContent).toContain("7");
  });

  it("still emits one span per coloured run", () => {
    const { getByRole } = renderLine();
    const word = getByRole("button");
    const wrapper = word.firstElementChild as HTMLElement;
    expect(wrapper.children).toHaveLength(3);
    expect(
      Array.from(wrapper.children).some(
        (child) => (child as HTMLElement).style.color !== "",
      ),
    ).toBe(true);
  });

  it("fires onWordClick with the full WordClickedData payload", () => {
    const onWordClick = vi.fn();
    const { getByRole } = renderLine({ onWordClick });
    fireEvent.click(getByRole("button"));
    expect(onWordClick).toHaveBeenCalledWith({
      id: 1,
      surahNumber: 2,
      ayahNumber: 6,
      position: 1,
      text: segWord.text,
      charType: "word",
    });
  });

  it("disables coloured ahkam runs when ahkam is false", () => {
    const { getByRole } = renderLine({ ahkam: false });
    const word = getByRole("button");
    const wrapper = word.firstElementChild as HTMLElement;
    expect(wrapper.children).toHaveLength(0);
    expect(wrapper.textContent).toBe(segWord.text);
  });

  it("matches highlightedWords by id when present", () => {
    const { getByRole } = renderLine({
      highlightedWords: [{ surah: 9, verse: 9, position: 9, id: 1 }],
    });
    expect((getByRole("button") as HTMLElement).style.backgroundColor).not.toBe("");
  });

  it("highlights selectedWordId and clears when null", () => {
    const { getByRole, rerender } = renderLine({ selectedWordId: 1 });
    expect((getByRole("button") as HTMLElement).style.backgroundColor).not.toBe("");
    rerender(<Line {...lineProps({ selectedWordId: null })} />);
    expect((getByRole("button") as HTMLElement).style.backgroundColor).toBe("");
  });

  it("fires onWordLongPress after 500 ms and suppresses the click", () => {
    vi.useFakeTimers();
    const onWordClick = vi.fn();
    const onWordLongPress = vi.fn();
    const { getByRole } = renderLine({ onWordClick, onWordLongPress });
    const word = getByRole("button");
    fireEvent.pointerDown(word, { clientX: 5, clientY: 5 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onWordLongPress).toHaveBeenCalledWith({
      id: 1,
      surahNumber: 2,
      ayahNumber: 6,
      position: 1,
      text: segWord.text,
      charType: "word",
    });
    fireEvent.click(word);
    expect(onWordClick).not.toHaveBeenCalled();
  });

  it("renders range highlight backdrop underneath single verse highlight", () => {
    const w1: WordLayout = { ...segWord, id: 10, surah: 2, verse: 5, position: 1 };
    const w2: WordLayout = { ...segWord, id: 11, surah: 2, verse: 6, position: 1 };
    const w3: WordLayout = { ...segWord, id: 12, surah: 2, verse: 7, position: 1 };
    const { container } = renderLine({
      line: { ...line, words: [w1, w2, w3] },
      highlightedVerseRange: {
        from: { surah: 2, verse: 5 },
        to: { surah: 2, verse: 7 },
      },
      highlightedVerse: { surah: 2, verse: 6 },
      rangeHighlightColor: "rgba(0, 200, 100, 0.2)",
    });
    const rangeEls = container.querySelectorAll("[data-range-highlight]");
    const verseEls = container.querySelectorAll("[data-verse-highlight]");
    expect(rangeEls).toHaveLength(1);
    expect(verseEls).toHaveLength(1);
    expect((rangeEls[0] as HTMLElement).style.backgroundColor).toBe(
      "rgba(0, 200, 100, 0.2)",
    );
    // Range element appears before verse element in DOM order (painted underneath).
    expect(
      rangeEls[0].compareDocumentPosition(verseEls[0]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("supports highlightedVerseRange='page'", () => {
    const { container } = renderLine({ highlightedVerseRange: "page" });
    expect(container.querySelectorAll("[data-range-highlight]")).toHaveLength(1);
  });

  it("masks hidden words without disabling click handlers and supports reveal overrides", () => {
    const onWordClick = vi.fn();
    const { getByRole, rerender } = renderLine({
      hidden: "page",
      maskStyle: "blank",
      onWordClick,
    });
    const word = getByRole("button");
    expect(word.dataset.hidden).toBe("true");
    expect((word.firstElementChild as HTMLElement).style.opacity).toBe("0");

    fireEvent.click(word);
    expect(onWordClick).toHaveBeenCalledTimes(1);

    rerender(
      <Line
        {...lineProps({
          hidden: "page",
          revealedWords: [{ surah: 2, verse: 6, position: 1, id: 1 }],
        })}
      />,
    );
    expect(getByRole("button").dataset.hidden).toBeUndefined();
    expect((getByRole("button").firstElementChild as HTMLElement).style.opacity).toBe("");

    rerender(
      <Line
        {...lineProps({
          hidden: "page",
          revealedVerses: [{ surah: 2, verse: 6 }],
        })}
      />,
    );
    expect(getByRole("button").dataset.hidden).toBeUndefined();
  });

  it("applies underline and blur mask styles", () => {
    const { getByRole, rerender } = renderLine({
      hidden: true,
      maskStyle: "underline",
    });
    expect(getByRole("button").style.borderBottom).toContain("dashed");
    expect((getByRole("button").firstElementChild as HTMLElement).style.opacity).toBe("0");

    rerender(
      <Line
        {...lineProps({
          hidden: true,
          maskStyle: "blur",
        })}
      />,
    );
    expect((getByRole("button").firstElementChild as HTMLElement).style.filter).toBe(
      "blur(6px)",
    );
  });

  it("keeps ayah markers visible by default and hides them when hideAyahMarkers is true", () => {
    const endWord: WordLayout = {
      ...segWord,
      id: 2,
      position: 2,
      text: "٦",
      charType: "end",
    };
    const { getByRole, rerender } = renderLine({
      line: { ...line, words: [endWord] },
      hidden: "page",
    });
    expect(getByRole("button").dataset.hidden).toBeUndefined();

    rerender(
      <Line
        {...lineProps({
          line: { ...line, words: [endWord] },
          hidden: "page",
          hideAyahMarkers: true,
        })}
      />,
    );
    expect(getByRole("button").dataset.hidden).toBe("true");
  });

  it("hides headers only when hideHeaders is true", () => {
    const { container, rerender } = renderLine({
      line: headerLine,
      hidden: "page",
    });
    expect(container.querySelector("[data-hidden='true']")).toBeNull();

    rerender(
      <Line
        {...lineProps({
          line: headerLine,
          hidden: "page",
          hideHeaders: true,
        })}
      />,
    );
    const hiddenHeader = container.querySelector("[data-hidden='true']") as HTMLElement;
    expect(hiddenHeader).toBeTruthy();
    expect(hiddenHeader.style.opacity).toBe("0");
  });
});
