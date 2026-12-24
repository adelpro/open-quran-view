import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import Line from "../line";
import type { LineLayout, WordClickedData, WordLayout, WordLocation } from "../../../core";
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
});
