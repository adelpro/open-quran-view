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
      },
      props.children,
    );
  },
}));

import type { WordLayout } from "../../../core";
import { INK_PADDING_EM } from "../line-content";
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

  it("pads centred text vertically so descenders and marks are not clipped", () => {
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
    // The Text view is the clip region on Android, so it must be taller than
    // the font's own ascent and descent by this proportional margin.
    // The first Text is the centred line itself; the rest are nested words.
    const lineText = getAllByTestId("line-text")[0];
    expect(Number(lineText.getAttribute("data-padding-vertical"))).toBeCloseTo(
      20 * INK_PADDING_EM,
      6,
    );
  });

  it("pads each word of a justified line vertically", () => {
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
    const texts = getAllByTestId("line-text");
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) {
      expect(Number(text.getAttribute("data-padding-vertical"))).toBeCloseTo(
        20 * INK_PADDING_EM,
        6,
      );
    }
  });
});
