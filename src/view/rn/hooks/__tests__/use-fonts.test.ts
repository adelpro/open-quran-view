import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

// Track every loader call. Module-level dedup in font-loader.rn is
// what we want to verify — a real `loadFont` for the same (layout, page)
// is invoked exactly once across multiple renderHook calls.
const loadFont = vi.fn();
const loadBismillahFont = vi.fn();
const loadSurahNameFont = vi.fn();
const loadAyatMarkerFont = vi.fn();

loadFont.mockResolvedValue(undefined);
loadBismillahFont.mockResolvedValue(undefined);
loadSurahNameFont.mockResolvedValue(undefined);
loadAyatMarkerFont.mockResolvedValue(undefined);

vi.mock("../../../../core/font-loader.rn", () => ({
  loadFont: (layout: string, page: number, variant?: string) =>
    variant === undefined ? loadFont(layout, page) : loadFont(layout, page, variant),
  loadBismillahFont: (layout: string) => loadBismillahFont(layout),
  loadSurahNameFont: (id?: string) => loadSurahNameFont(id),
  loadAyatMarkerFont: (layout: string) => loadAyatMarkerFont(layout),
  surahNumberToFontCode: (n: number) => `surah${String(n).padStart(3, "0")}`,
  __resetFontCacheForTests: vi.fn(),
}));

import { clearReadyFontsCache, useFonts } from "../use-fonts";
import { __resetFontCacheForTests } from "../../../../core/font-loader.rn";

describe("useFonts", () => {
  beforeEach(() => {
    loadFont.mockClear();
    loadBismillahFont.mockClear();
    loadSurahNameFont.mockClear();
    loadAyatMarkerFont.mockClear();
    clearReadyFontsCache();
    __resetFontCacheForTests();
  });

  it("starts in not-ready state", () => {
    const { result } = renderHook(() => useFonts("hafs-tanzil-unicode", 1));
    expect(result.current.ready).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("loads the page, bismillah, surah-name and ayah-marker fonts", async () => {
    const { result } = renderHook(() => useFonts("hafs-tanzil-unicode", 1));

    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(loadFont).toHaveBeenCalledWith("hafs-tanzil-unicode", 1);
    expect(loadBismillahFont).toHaveBeenCalledWith("hafs-tanzil-unicode");
    expect(loadSurahNameFont).toHaveBeenCalledTimes(1);
    // The ayah-end glyphs are a separate font pack now that no per-page QCF
    // face carries them.
    expect(loadAyatMarkerFont).toHaveBeenCalledWith("hafs-tanzil-unicode");
  });

  it("forwards the requested face to the loader", async () => {
    const { result } = renderHook(() =>
      useFonts("hafs-tanzil-unicode", 1, "amiri"),
    );

    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(loadFont).toHaveBeenCalledWith("hafs-tanzil-unicode", 1, "amiri");
  });

  it("stays synchronously ready across pages for global-font layouts and reloads when layout changes", async () => {
    const { result, rerender } = renderHook(
      ({ layout, page }: { layout: "hafs-tanzil-unicode" | "hafs-madani-unicode"; page: number }) =>
        useFonts(layout, page),
      { initialProps: { layout: "hafs-tanzil-unicode" as const, page: 1 } },
    );

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(loadFont).toHaveBeenCalledTimes(1);

    rerender({ layout: "hafs-tanzil-unicode", page: 50 });
    expect(result.current.ready).toBe(true);
    expect(loadFont).toHaveBeenCalledTimes(1);

    rerender({ layout: "hafs-madani-unicode", page: 50 });
    await waitFor(() => expect(loadFont).toHaveBeenCalledTimes(2));
    expect(loadFont).toHaveBeenLastCalledWith("hafs-madani-unicode", 1);
  });

  it("loads the selected surah-name face", async () => {
    const { result } = renderHook(() =>
      useFonts("hafs-tanzil-unicode", 2, undefined, "qul"),
    );

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(loadSurahNameFont).toHaveBeenCalledWith("qul");
  });

  it("reloads when the surah-name face changes", async () => {
    const { result, rerender } = renderHook(
      ({ face }: { face: "v4" | "qul" }) =>
        useFonts("hafs-tanzil-unicode", 2, undefined, face),
      { initialProps: { face: "v4" as const } },
    );

    await waitFor(() => expect(result.current.ready).toBe(true));
    rerender({ face: "qul" });
    await waitFor(() => expect(loadSurahNameFont).toHaveBeenCalledWith("qul"));
  });

  it("surfaces errors from any loader", async () => {
    loadFont.mockRejectedValueOnce(new Error("font missing"));

    const { result } = renderHook(() => useFonts("hafs-tanzil-unicode", 1));
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.error?.message).toBe("font missing");
  });

  it("does not commit state if cancelled before load resolves", async () => {
    let resolveFirst: (() => void) | null = null;
    loadFont.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveFirst = resolve;
        }),
    );

    const { result, rerender } = renderHook(
      ({ layout, page }: { layout: "hafs-tanzil-unicode" | "hafs-madani-unicode"; page: number }) =>
        useFonts(layout, page),
      { initialProps: { layout: "hafs-tanzil-unicode" as const, page: 1 } },
    );

    // Trigger a re-render with a new layout BEFORE the first load resolves.
    rerender({ layout: "hafs-madani-unicode", page: 1 });
    // Restore the default mock so the second load resolves immediately.
    loadFont.mockResolvedValue(undefined);
    await waitFor(() => expect(result.current.ready).toBe(true));

    // Now resolve the FIRST (cancelled) load — should be ignored.
    await act(async () => {
      resolveFirst!();
      await Promise.resolve();
    });
    // State should still reflect the SECOND (committed) load: ready=true.
    expect(result.current.ready).toBe(true);
  });
});