import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, waitFor } from "@testing-library/dom";
import { serveDisk } from "../../../test/serve-disk";
import { clearCache, getCachedPage } from "../../../core";
import { OpenQuranView, prefetchPage, type OpenQuranViewElement } from "../index";

class FontFaceStub {
  family: string;
  source: unknown;
  constructor(family: string, source: unknown) {
    this.family = family;
    this.source = source;
  }
  load() {
    return Promise.resolve(this);
  }
}

const mount = async (
  attrs: Record<string, string> = {},
  beforeAppend?: (el: OpenQuranView) => void,
): Promise<OpenQuranView> => {
  const el = new OpenQuranView();
  const all: Record<string, string> = {
    "mushaf-layout": "hafs-tanzil-unicode",
    page: "1",
    width: "600",
    height: "850",
    ...attrs,
  };
  for (const [name, value] of Object.entries(all)) el.setAttribute(name, value);
  beforeAppend?.(el);
  document.body.appendChild(el);
  await waitFor(() => expect(el.shadowRoot?.querySelector(".quran-word")).toBeTruthy(), {
    timeout: 5000,
  });
  return el;
};

const textWord = (el: OpenQuranView): HTMLElement => {
  const words = Array.from(
    el.shadowRoot!.querySelectorAll<HTMLElement>(".quran-word"),
  );
  const word = words.find((w) => w.dataset.verse !== "0");
  expect(word).toBeTruthy();
  return word!;
};

const highlighted = (el: HTMLElement): boolean =>
  el.style.backgroundColor.includes("255, 215, 0");

describe("OpenQuranView web interaction", () => {
  beforeEach(() => {
    serveDisk();
    vi.stubGlobal("FontFace", FontFaceStub);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(() => {
    document.body.innerHTML = "";
    clearCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("dispatches wordClick with the full WordClickedData payload", async () => {
    const el = await mount();
    const word = textWord(el);
    const handler = vi.fn();
    el.addEventListener("wordClick", (event) => handler(event));
    fireEvent.click(word);
    expect(handler).toHaveBeenCalledTimes(1);
    const detail = (handler.mock.calls[0][0] as CustomEvent).detail;
    expect(detail).toEqual({
      id: Number(word.dataset.wordId),
      surahNumber: Number(word.dataset.surah),
      ayahNumber: Number(word.dataset.verse),
      position: Number(word.dataset.position),
      text: word.textContent,
      charType: "word",
    });
  });

  it("selects clicked words internally and supports controlled selected-word-id", async () => {
    const el = await mount();
    const word = textWord(el);
    fireEvent.click(word);
    expect(highlighted(word)).toBe(true);

    el.setAttribute("selected-word-id", "");
    await waitFor(() => expect(highlighted(word)).toBe(false));
    fireEvent.click(word);
    expect(highlighted(word)).toBe(false);

    el.removeAttribute("selected-word-id");
    fireEvent.click(word);
    expect(highlighted(word)).toBe(true);

    el.selectedWordId = Number(word.dataset.wordId);
    expect(highlighted(word)).toBe(true);
    el.selectedWordId = undefined;
    expect(el.hasAttribute("selected-word-id")).toBe(false);
  });

  it("fires wordLongPress after 500 ms, cancels on movement, and suppresses the click", async () => {
    const el = await mount();
    const word = textWord(el);
    vi.useFakeTimers();
    const longPress = vi.fn();
    const click = vi.fn();
    el.addEventListener("wordLongPress", (event) => longPress(event));
    el.addEventListener("wordClick", (event) => click(event));
    const pointer = (type: string, clientX = 5, clientY = 5) =>
      word.dispatchEvent(
        new MouseEvent(type, { bubbles: true, clientX, clientY }),
      );
    pointer("pointerdown");
    vi.advanceTimersByTime(500);
    expect(longPress).toHaveBeenCalledTimes(1);
    pointer("pointerup");
    fireEvent.click(word);
    expect(click).not.toHaveBeenCalled();

    pointer("pointerdown");
    pointer("pointermove", 25, 5);
    vi.advanceTimersByTime(500);
    expect(longPress).toHaveBeenCalledTimes(1);
  });

  it("draws ink only when ahkam=false", async () => {
    const on = await mount();
    const colored = (root: OpenQuranView) =>
      Array.from(root.shadowRoot!.querySelectorAll<HTMLElement>(".quran-word")).some(
        (word) =>
          Array.from(word.children).some(
            (child) => (child as HTMLElement).style.color !== "",
          ),
      );
    expect(colored(on)).toBe(true);

    document.body.innerHTML = "";
    const off = await mount({ ahkam: "false" });
    expect(colored(off)).toBe(false);
  });

  it("supports keyboard word activation and arrow page navigation", async () => {
    const el = await mount();
    const word = textWord(el);
    const click = vi.fn();
    const pageChange = vi.fn();
    el.addEventListener("wordClick", (event) => click(event));
    el.addEventListener("pageChange", (event) => pageChange(event));
    fireEvent.keyDown(word, { key: "Enter" });
    expect(click).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(el.page).toBe(2);
    expect(pageChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 2 }),
    );
  });

  it("exports OpenQuranViewElement and prefetchPage", () => {
    const _type: OpenQuranViewElement = new OpenQuranView();
    expect(_type).toBeTruthy();
    expect(typeof prefetchPage).toBe("function");
  });
  it("draws the fallback header in the selected surah-name face with QUL surah 1 fallback", async () => {
    const qul = await mount({
      "surah-name-font": "qul",
      "ornament-style": "none",
      page: "1",
    });
    const header = qul.shadowRoot!.querySelector(".quran-surah-name") as HTMLElement;
    expect(header.textContent).toContain("surah001");
    expect(header.style.fontFamily).toContain("SurahNameFont");

    document.body.innerHTML = "";
    const v2 = await mount({
      "surah-name-font": "v2",
      "ornament-style": "none",
      page: "2",
    });
    const header2 = v2.shadowRoot!.querySelector(".quran-surah-name") as HTMLElement;
    expect(header2.textContent).toContain("surah002");
    expect(header2.style.fontFamily).toContain("SurahNameV2");
  });

  it("applies background-color, vertical-padding, and dispatches fitScale with override 0", async () => {
    const measured = (w: number, h: number): DOMRect =>
      ({
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: w,
        bottom: h,
        width: w,
        height: h,
        toJSON: () => ({}),
      }) as DOMRect;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      measureText: () => ({
        width: 10,
        actualBoundingBoxAscent: 5,
        actualBoundingBoxDescent: 2,
        fontBoundingBoxAscent: 5,
        fontBoundingBoxDescent: 2,
      }),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.classList?.contains("quran-line")) return measured(600, 24);
        if (this.hasAttribute?.("data-word-row")) return measured(580, 24);
        if (this.classList?.contains("quran-word")) return measured(20, 24);
        return measured(0, 0);
      },
    );
    const fitScale = vi.fn();
    const el = await mount(
      {
        "background-color": "rgb(1, 2, 3)",
        "vertical-padding": "0",
        "fit-scale-override": "0",
      },
      (created) => created.addEventListener("fitScale", (event) => fitScale(event)),
    );
    const container = el.shadowRoot!.querySelector(".quran-viewer") as HTMLElement;
    expect(container.style.background).toContain("rgb(1, 2, 3)");
    await waitFor(() => expect(fitScale).toHaveBeenCalled());
    const word = textWord(el);
    await waitFor(() => expect(parseFloat(word.style.fontSize)).toBe(0));
    expect(typeof (fitScale.mock.calls[0][0] as CustomEvent).detail).toBe("number");

    document.body.innerHTML = "";
    const byDefault = await mount();
    const defaultTop = parseFloat(
      (byDefault.shadowRoot!.querySelector(".quran-line") as HTMLElement).style.top,
    );
    document.body.innerHTML = "";
    const flush = await mount({ "vertical-padding": "0" });
    const flushTop = parseFloat(
      (flush.shadowRoot!.querySelector(".quran-line") as HTMLElement).style.top,
    );
    expect(flushTop).toBeLessThan(defaultTop);
  });

  it("draws the surah header name in white on dark theme", async () => {
    const dark = await mount({ theme: "dark" });
    const label = dark.shadowRoot!.querySelector(
      "[data-surah-label]",
    ) as HTMLElement | null;
    expect(label?.style.color).toBe("rgb(255, 255, 255)");

    document.body.innerHTML = "";
    const fallback = await mount({
      theme: "dark",
      "ornament-style": "none",
      page: "1",
    });
    const header = fallback.shadowRoot!.querySelector(
      ".quran-surah-name",
    ) as HTMLElement;
    expect(header.style.color).toBe("rgb(255, 255, 255)");
  });

  it("renders a prefetched page without refetching it", async () => {
    await prefetchPage("hafs-tanzil-unicode", 2);
    expect(getCachedPage("hafs-tanzil-unicode", 2)).not.toBeNull();
    const fetchSpy = globalThis.fetch as unknown as ReturnType<typeof vi.fn>;
    const before = fetchSpy.mock.calls.length;
    await mount({ page: "2" });
    const pageFetches = fetchSpy.mock.calls
      .slice(before)
      .filter((call) => String(call[0]).includes("pages/002.json"));
    expect(pageFetches).toHaveLength(0);
  });
});
