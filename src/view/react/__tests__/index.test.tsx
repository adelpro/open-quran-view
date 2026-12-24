import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

const h = vi.hoisted(() => {
  const word = {
    id: 1,
    position: 1,
    text: "بِسْمِ",
    pageNumber: 1,
    charType: "word",
    surah: 1,
    verse: 1,
  };
  const layout = {
    pageNumber: 1,
    lines: [
      {
        lineNumber: 1,
        lineType: "text",
        x: 0,
        y: 20,
        width: 340,
        height: 24,
        isCentered: false,
        words: [word],
      },
    ],
    metrics: {
      pageWidth: 340,
      pageHeight: 560,
      lineHeight: 24,
      baselineOffset: 5,
      pagePadding: { top: 20, bottom: 20, left: 10, right: 10 },
    },
  };
  const page = { pageNumber: 1, lines: [] };
  return { layout, page };
});

vi.mock("../../../core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../core")>();
  return {
    ...actual,
    createLayoutCalculator: vi.fn(() => ({
      calculatePageLayout: () => h.layout,
    })),
    loadPage: vi.fn(async () => h.page),
    loadFont: vi.fn(async () => {}),
    loadBismillahFont: vi.fn(async () => {}),
    loadSurahNameFont: vi.fn(async () => {}),
    loadAyatMarkerFont: vi.fn(async () => {}),
    getBismillahWords: vi.fn(async () => []),
    getCachedPage: vi.fn(() => null),
    pageFitScale: vi.fn(() => 0.5),
  };
});

import { createLayoutCalculator, getCachedPage } from "../../../core";
import { OpenQuranView, prefetchPage } from "../index";

const rect = (width: number, height: number) =>
  ({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  }) as DOMRect;

describe("OpenQuranView geometry, sizing and cache", () => {
  beforeEach(() => {
    vi.mocked(getCachedPage).mockReturnValue(null);
    vi.mocked(createLayoutCalculator).mockClear();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      measureText: () => ({
        width: 40,
        actualBoundingBoxAscent: 10,
        actualBoundingBoxDescent: 4,
        fontBoundingBoxAscent: 10,
        fontBoundingBoxDescent: 4,
      }),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.hasAttribute("data-word-row")) return rect(340, 24);
        if (this.hasAttribute("data-line")) return rect(340, 24);
        if (this.hasAttribute("data-word")) return rect(40, 24);
        return rect(0, 0);
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("forwards verticalPadding to createLayoutCalculator and applies backgroundColor", async () => {
    const { container } = render(
      <OpenQuranView
        page={1}
        width={400}
        height={600}
        verticalPadding={0}
        backgroundColor="rgb(1, 2, 3)"
      />,
    );
    await waitFor(() => expect(container.querySelector("[data-word]")).not.toBeNull());
    expect(createLayoutCalculator).toHaveBeenCalledWith(
      expect.objectContaining({ verticalPadding: 0 }),
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.background).toContain("rgb(1, 2, 3)");
  });

  it("paints at fitScaleOverride 0 while reporting the measured scale", async () => {
    const onFitScale = vi.fn();
    const { container } = render(
      <OpenQuranView
        page={1}
        width={400}
        height={600}
        fitScaleOverride={0}
        onFitScale={onFitScale}
      />,
    );
    await waitFor(() => expect(container.querySelector("[data-word]")).not.toBeNull());
    await waitFor(() => expect(onFitScale).toHaveBeenCalledWith(0.5));
    const inner = (container.querySelector("[data-word]") as HTMLElement)
      .firstElementChild as HTMLElement;
    expect(parseFloat(inner.style.fontSize)).toBe(0);
  });

  it("uses the shared 1.42 divisor for word font size", async () => {
    const { container } = render(
      <OpenQuranView page={1} width={400} height={600} />,
    );
    await waitFor(() => expect(container.querySelector("[data-word]")).not.toBeNull());
    const inner = (container.querySelector("[data-word]") as HTMLElement)
      .firstElementChild as HTMLElement;
    await waitFor(() =>
      expect(parseFloat(inner.style.fontSize)).toBeCloseTo((24 / 1.42) * 0.5, 3),
    );
  });

  it("measures canvas text at the same 1.42 base size it paints", async () => {
    const context = {
      font: "",
      measureText: () => ({
        width: 40,
        actualBoundingBoxAscent: 10,
        actualBoundingBoxDescent: 4,
        fontBoundingBoxAscent: 10,
        fontBoundingBoxDescent: 4,
      }),
    };
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    const onFitScale = vi.fn();
    render(
      <OpenQuranView page={1} width={400} height={600} onFitScale={onFitScale} />,
    );
    await waitFor(() => expect(onFitScale).toHaveBeenCalled());
    expect(parseFloat(context.font)).toBeCloseTo(24 / 1.42, 5);
  });

  it("exports prefetchPage and renders a cached page without a loading state", async () => {
    vi.mocked(getCachedPage).mockReturnValue(h.page as never);
    const { container } = render(
      <OpenQuranView page={1} width={400} height={600} />,
    );
    expect(container.textContent).not.toContain("جاري التحميل");
    await waitFor(() => expect(container.querySelector("[data-word]")).not.toBeNull());
    expect(typeof prefetchPage).toBe("function");
    expect(getCachedPage).toHaveBeenCalledWith("hafs-tanzil-unicode", 1);
  });

  it("selects clicked words internally and clears under controlled selectedWordId null", async () => {
    const onWordClick = vi.fn();
    const { container, rerender } = render(
      <OpenQuranView page={1} width={400} height={600} onWordClick={onWordClick} />,
    );
    await waitFor(() => expect(container.querySelector("[data-word]")).not.toBeNull());
    const word = container.querySelector("[data-word]") as HTMLElement;
    fireEvent.click(word);
    await waitFor(() => expect(word.style.backgroundColor).not.toBe(""));
    expect(onWordClick).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        surahNumber: 1,
        ayahNumber: 1,
        position: 1,
        charType: "word",
      }),
    );

    rerender(
      <OpenQuranView page={1} width={400} height={600} selectedWordId={null} />,
    );
    await waitFor(() =>
      expect(
        (container.querySelector("[data-word]") as HTMLElement).style
          .backgroundColor,
      ).toBe(""),
    );
    fireEvent.click(container.querySelector("[data-word]") as HTMLElement);
    expect(
      (container.querySelector("[data-word]") as HTMLElement).style
        .backgroundColor,
    ).toBe("");
  });
});
