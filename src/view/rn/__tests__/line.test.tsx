import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("react-native", () => ({
  View: (props: { children?: React.ReactNode; style?: Record<string, unknown> }) =>
    React.createElement(
      "div",
      {
        "data-testid": "line-view",
        "data-overflow": String(props.style?.overflow),
      },
      props.children,
    ),
  Text: (props: { children?: React.ReactNode }) =>
    React.createElement("span", null, props.children),
}));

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
});
