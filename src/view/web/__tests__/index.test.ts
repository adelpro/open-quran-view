import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, waitFor } from "@testing-library/dom";
import { serveDisk } from "../../../test/serve-disk";
import { clearCache } from "../../../core";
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

const mount = async (attrs: Record<string, string> = {}): Promise<OpenQuranView> => {
  const el = new OpenQuranView();
  const all: Record<string, string> = {
    "mushaf-layout": "hafs-tanzil-unicode",
    page: "1",
    width: "600",
    height: "850",
    ...attrs,
  };
  for (const [name, value] of Object.entries(all)) el.setAttribute(name, value);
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
    el.addEventListener("wordClick", handler as EventListener);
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
    el.addEventListener("wordLongPress", longPress as EventListener);
    el.addEventListener("wordClick", click as EventListener);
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
    el.addEventListener("wordClick", click as EventListener);
    el.addEventListener("pageChange", pageChange as EventListener);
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
});
