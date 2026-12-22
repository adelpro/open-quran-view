import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
  Image: (props: Record<string, unknown>) => React.createElement("img", props),
  View: (props: { children?: React.ReactNode; style?: Record<string, unknown> }) =>
    React.createElement(
      "div",
      {
        "data-testid": "line-view",
        "data-overflow": String(props.style?.overflow),
      },
      props.children,
    ),
  Text: (props: {
    children?: React.ReactNode;
    style?: Record<string, unknown> | Array<Record<string, unknown> | null>;
  }) => {
    const style = Array.isArray(props.style)
      ? Object.assign({}, ...props.style.filter(Boolean))
      : (props.style ?? {});
    return React.createElement(
      "span",
      {
        "data-testid": "line-text",
        "data-padding-vertical": String(style.paddingVertical),
        "data-include-font-padding": String(style.includeFontPadding),
      },
      props.children,
    );
  },
}));

import type { WordLayout } from "../../../core";
import { Line } from "../line";

describe("Line", () => {
  it("lets glyphs paint outside the line box instead of clipping", () => {
    const { getByTestId } = render(
      <Line
        line={{
          lineNumber: 2,
          x: 0,
          y: 20,
          width: 100,
          height: 20,
          isCentered: true,
          lineType: "bismillah",
          words: [],
        }}
        fontSize={16}
        mushafLayout="hafs-tanzil-unicode"
        selectedWordId={null}
        bismillahWords={[]}
        centered
      />,
    );
    expect(getByTestId("line-view").getAttribute("data-overflow")).toBe("visible");
  });

  const word = {
    id: 1,
    surah: 114,
    verse: 1,
    position: 1,
    text: "x",
    pageNumber: 604,
    charType: "word",
  } as unknown as WordLayout;

  it("omits vertical padding and disables Android font padding on centred text", () => {
    const { getAllByTestId } = render(
      <Line
        line={{
          lineNumber: 3,
          x: 0,
          y: 20,
          width: 100,
          height: 20,
          isCentered: true,
          lineType: "text",
          words: [word],
        }}
        fontSize={20}
        mushafLayout="hafs-tanzil-unicode"
        selectedWordId={null}
        centered
      />,
    );
    // The first Text is the centred line itself; the rest are nested words.
    const lineText = getAllByTestId("line-text")[0];
    expect(lineText.getAttribute("data-padding-vertical")).toBe("undefined");
    expect(lineText.getAttribute("data-include-font-padding")).toBe("false");
  });

  it("allows overflow on justified word rows and disables Android font padding per word", () => {
    const { getAllByTestId } = render(
      <Line
        line={{
          lineNumber: 4,
          x: 0,
          y: 20,
          width: 100,
          height: 20,
          isCentered: false,
          lineType: "text",
          words: [word],
        }}
        fontSize={20}
        mushafLayout="hafs-tanzil-unicode"
        selectedWordId={null}
      />,
    );
    const views = getAllByTestId("line-view");
    expect(views.length).toBeGreaterThanOrEqual(2);
    for (const view of views) {
      expect(view.getAttribute("data-overflow")).toBe("visible");
    }
    const texts = getAllByTestId("line-text");
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) {
      expect(text.getAttribute("data-padding-vertical")).toBe("undefined");
      expect(text.getAttribute("data-include-font-padding")).toBe("false");
    }
  });
});
