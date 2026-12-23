import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

const h = vi.hoisted(() => {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = true;
  const layout = {
    pageNumber: 3,
    lines: [
      {
        lineNumber: 1,
        lineType: "header",
        x: 0,
        y: 10,
        width: 200,
        height: 12,
        words: [],
      },
      {
        lineNumber: 2,
        lineType: "text",
        x: 8,
        y: 40,
        width: 184,
        // A header page scales every line down to fit, so this text line is
        // shorter than the unscaled page line height in the metrics below.
        height: 20,
        words: [{ id: 1 }],
      },
    ],
    metrics: {
      pageWidth: 200,
      pageHeight: 300,
      lineHeight: 24,
      baselineOffset: 5,
      pagePadding: { top: 0, bottom: 0, left: 0, right: 0 },
    },
  };
  return {
    layout,
    captured: { page: [] as Array<Record<string, unknown>>, measure: [] as Array<Record<string, unknown>> },
  };
});

vi.mock("../../../core/layout-calculator", () => ({
  createLayoutCalculator: () => ({
    calculatePageLayout: () => h.layout,
  }),
}));

vi.mock("../hooks/use-page-data", () => ({
  usePageData: () => ({ data: {}, loading: false, error: null }),
}));

vi.mock("../hooks/use-fonts", () => ({
  useFonts: () => ({ ready: true, error: null }),
}));

vi.mock("../hooks/use-bismillah", () => ({
  useBismillah: () => [],
}));

vi.mock("../../../core/font-loader.rn", () => ({
  loadSurahNameFont: async () => {},
  surahNumberToFontCode: () => "",
}));

vi.mock("../../../core/data-loader.rn", () => ({
  getPageFromJson: async () => null,
  getPagesJson: async () => [],
  getPackIndexFromJson: async () => null,
  getBismillahFromJson: () => null,
  clearPageCache: () => {},
}));

vi.mock("../page", () => ({
  Page: (props: Record<string, unknown>) => {
    h.captured.page.push(props);
    return React.createElement("div", null, "page");
  },
}));

vi.mock("../measure-lines", async () => {
  const React = await import("react");
  return {
    MeasureLines: (props: { onScale: (scale: number) => void }) => {
      h.captured.measure.push(props as unknown as Record<string, unknown>);
      React.useEffect(() => {
        props.onScale(0.8);
      }, [props.onScale]);
      return null;
    },
  };
});

import { OpenQuranViewRN } from "../index";

describe("OpenQuranViewRN fit scale and full-height metrics", () => {
  beforeEach(() => {
    h.captured.page.length = 0;
    h.captured.measure.length = 0;
  });

  it("keeps line metrics full height and sizes text from the text line height", async () => {
    const onFitScale = vi.fn();
    const { findByText } = render(
      <OpenQuranViewRN page={3} width={200} height={300} onFitScale={onFitScale} />,
    );
    await findByText("page");

    expect(h.captured.measure[0].layout).toBe(h.layout);
    expect(h.captured.measure[0].baseFontSize).toBeCloseTo(20 / 1.42, 6);

    const page = h.captured.page.at(-1)!;
    expect(page.layout).toBe(h.layout);
    expect(page.layout.lines[1].y).toBe(40);
    expect(page.layout.lines[1].height).toBe(20);
    expect(page.fontSize).toBeCloseTo((20 / 1.42) * 0.8, 6);
    expect(onFitScale).toHaveBeenCalledWith(0.8);
  });

  it("uses fitScaleOverride for painting while still reporting the measured scale", async () => {
    const onFitScale = vi.fn();
    const { rerender, findByText } = render(
      <OpenQuranViewRN
        page={3}
        width={200}
        height={300}
        fitScaleOverride={0.5}
        onFitScale={onFitScale}
      />,
    );
    await findByText("page");

    expect(onFitScale).toHaveBeenCalledWith(0.8);
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.5, 6);
    expect(h.captured.page.at(-1)!.layout).toBe(h.layout);

    rerender(
      <OpenQuranViewRN
        page={3}
        width={200}
        height={300}
        fitScaleOverride={0.65}
        onFitScale={onFitScale}
      />,
    );
    await findByText("page");
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.65, 6);
  });
});
