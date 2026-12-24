import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";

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
    nextScale: 0.8,
    autoReport: true,
    latestOnScale: null as ((scale: number, isComplete?: boolean) => void) | null,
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
    MeasureLines: (props: {
      onScale: (scale: number, isComplete?: boolean) => void;
    }) => {
      const { onScale } = props;
      h.captured.measure.push(props as unknown as Record<string, unknown>);
      h.latestOnScale = onScale;
      React.useEffect(() => {
        if (h.autoReport) onScale(h.nextScale, true);
      }, [onScale]);
      return null;
    },
  };
});

import { clearFitScaleCache, OpenQuranViewRN } from "../index";

describe("OpenQuranViewRN fit scale and full-height metrics", () => {
  beforeEach(() => {
    clearFitScaleCache();
    h.nextScale = 0.8;
    h.autoReport = true;
    h.latestOnScale = null;
    h.captured.page.length = 0;
    h.captured.measure.length = 0;
  });

  afterEach(() => {
    cleanup();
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

  it("highlights the controlled selectedWordId and clears when it becomes null", async () => {
    const { rerender, findByText } = render(
      <OpenQuranViewRN page={3} width={200} height={300} selectedWordId={7} />,
    );
    await findByText("page");
    expect(h.captured.page.at(-1)!.selectedWordId).toBe(7);

    rerender(
      <OpenQuranViewRN page={3} width={200} height={300} selectedWordId={null} />,
    );
    await findByText("page");
    expect(h.captured.page.at(-1)!.selectedWordId).toBeNull();
  });

  it("selects a pressed word internally when selectedWordId is uncontrolled", async () => {
    const onWordPress = vi.fn();
    const { findByText } = render(
      <OpenQuranViewRN
        page={3}
        width={200}
        height={300}
        onWordPress={onWordPress}
      />,
    );
    await findByText("page");

    act(() => {
      (
        h.captured.page.at(-1)!.onWordPress as (data: { id: number }) => void
      )({ id: 9 });
    });
    expect(onWordPress).toHaveBeenCalledWith({ id: 9 });
    expect(h.captured.page.at(-1)!.selectedWordId).toBe(9);
  });

  it("does not override a controlled selectedWordId on word press", async () => {
    const onWordLongPress = vi.fn();
    const { findByText } = render(
      <OpenQuranViewRN
        page={3}
        width={200}
        height={300}
        selectedWordId={5}
        onWordLongPress={onWordLongPress}
      />,
    );
    await findByText("page");

    act(() => {
      (
        h.captured.page.at(-1)!
          .onWordLongPress as (data: { id: number }) => void
      )({ id: 9 });
    });
    expect(onWordLongPress).toHaveBeenCalledWith({ id: 9 });
    expect(h.captured.page.at(-1)!.selectedWordId).toBe(5);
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

  it("reuses cached fitScale without remounting MeasureLines and still calls onFitScale", async () => {
    const firstOnFitScale = vi.fn();
    const first = render(
      <OpenQuranViewRN
        page={3}
        width={200}
        height={300}
        onFitScale={firstOnFitScale}
      />,
    );
    await first.findByText("page");
    expect(h.captured.measure).toHaveLength(1);
    first.unmount();

    h.captured.measure.length = 0;
    const secondOnFitScale = vi.fn();
    const second = render(
      <OpenQuranViewRN
        page={3}
        width={200}
        height={300}
        onFitScale={secondOnFitScale}
      />,
    );
    await second.findByText("page");
    expect(h.captured.measure).toHaveLength(0);
    expect(secondOnFitScale).toHaveBeenCalledWith(0.8);
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.8, 6);
  });

  it("misses fitScaleCache when container width changes at the same height", async () => {
    const first = render(<OpenQuranViewRN page={3} width={200} height={300} />);
    await first.findByText("page");
    expect(h.captured.measure).toHaveLength(1);
    first.unmount();

    h.captured.measure.length = 0;
    h.nextScale = 0.6;
    const second = render(<OpenQuranViewRN page={3} width={160} height={300} />);
    await second.findByText("page");
    expect(h.captured.measure).toHaveLength(1);
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.6, 6);
  });

  it("paints on partial fallback without caching or unmounting MeasureLines until complete", async () => {
    h.autoReport = false;
    const onFitScale = vi.fn();
    const first = render(
      <OpenQuranViewRN page={3} width={200} height={300} onFitScale={onFitScale} />,
    );

    expect(h.latestOnScale).not.toBeNull();
    act(() => {
      h.latestOnScale!(0.95, false);
    });
    await first.findByText("page");
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.95, 6);
    // MeasureLines must remain mounted after a partial report.
    expect(h.latestOnScale).not.toBeNull();

    const beforeCompleteCount = h.captured.measure.length;
    act(() => {
      h.latestOnScale!(0.72, true);
    });
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.72, 6);
    first.unmount();

    // Revisiting should now hit the complete cached scale (0.72), not 0.95.
    h.captured.measure.length = 0;
    const revisit = render(
      <OpenQuranViewRN page={3} width={200} height={300} onFitScale={onFitScale} />,
    );
    await revisit.findByText("page");
    expect(beforeCompleteCount).toBeGreaterThanOrEqual(1);
    expect(h.captured.measure).toHaveLength(0);
    expect(h.captured.page.at(-1)!.fontSize).toBeCloseTo((20 / 1.42) * 0.72, 6);
  });

  it("paints at fitScaleOverride 0 while still reporting the measured scale", async () => {
    const onFitScale = vi.fn();
    const { findByText } = render(
      <OpenQuranViewRN page={3} width={200} height={300} fitScaleOverride={0} onFitScale={onFitScale} />,
    );
    await findByText("page");
    expect(onFitScale).toHaveBeenCalledWith(0.8);
    expect(h.captured.page.at(-1)!.fontSize).toBe(0);
  });

  it("selects a pressed word internally even without onWordPress", async () => {
    const { findByText } = render(<OpenQuranViewRN page={3} width={200} height={300} />);
    await findByText("page");
    act(() => {
      (h.captured.page.at(-1)!.onWordPress as (data: { id: number }) => void)({ id: 11 });
    });
    expect(h.captured.page.at(-1)!.selectedWordId).toBe(11);
  });

  it("long-pressing without a callback also selects internally", async () => {
    const { findByText } = render(<OpenQuranViewRN page={3} width={200} height={300} />);
    await findByText("page");
    act(() => {
      (h.captured.page.at(-1)!.onWordLongPress as (data: { id: number }) => void)({ id: 12 });
    });
    expect(h.captured.page.at(-1)!.selectedWordId).toBe(12);
  });
});
