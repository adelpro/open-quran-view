import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import Line from "../line";
import type { LineLayout, WordLayout } from "../../../core";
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
};

const renderLine = (options: string | RenderLineOptions = {}) => {
  const opts: RenderLineOptions =
    typeof options === "string" ? { fontVariant: options } : options;
  return render(
    <Line
      line={opts.line ?? line}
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
      fontVariant={opts.fontVariant}
      surahNameFont={opts.surahNameFont}
      ornamentStyle={opts.ornamentStyle}
    />,
  );
};

const headerLine: LineLayout = {
  ...line,
  lineType: "header",
  surahNumber: 2,
  words: [],
};

describe("Line word rendering", () => {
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

    // A flex formatting context gives every coloured run its own shaping
    // context, which breaks Arabic joining and word widths.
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
});
