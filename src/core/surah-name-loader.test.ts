import { beforeEach, describe, expect, it, vi } from "vitest";

const loadAsync = vi.fn().mockResolvedValue(undefined);
vi.mock("expo-font", () => ({
  loadAsync: (...args: unknown[]) => loadAsync(...args),
}));
vi.mock("./static/fonts.rn", () => ({
  staticFonts: {},
  surahNameAssets: {
    v4: () => 1,
    v2: () => 2,
    qul: () => 3,
  },
}));

import { __resetFontCacheForTests, loadSurahNameFont } from "./font-loader.rn";

describe("loadSurahNameFont", () => {
  beforeEach(() => {
    loadAsync.mockClear();
    __resetFontCacheForTests();
  });

  it("loads the default face under the legacy family", async () => {
    await loadSurahNameFont();
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameFont: 1 });
  });

  it("loads QUL under its own family", async () => {
    await loadSurahNameFont("qul");
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameQul: 3 });
  });

  it("loads v2 under its own family", async () => {
    await loadSurahNameFont("v2");
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameV2: 2 });
  });

  it("loads the default fallback face alongside QUL", async () => {
    await loadSurahNameFont("qul");
    expect(loadAsync).toHaveBeenCalledTimes(2);
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameQul: 3 });
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameFont: 1 });
  });

  it("loads each face once", async () => {
    await loadSurahNameFont("qul");
    await loadSurahNameFont("qul");
    expect(loadAsync).toHaveBeenCalledTimes(2);
  });

  it("treats an unknown id as v4", async () => {
    await loadSurahNameFont("bogus" as never);
    expect(loadAsync).toHaveBeenCalledWith({ SurahNameFont: 1 });
  });
});
