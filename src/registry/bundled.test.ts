import { describe, expect, it } from "vitest";
import {
  bundledFontPackIds,
  bundledLayoutIds,
  bundledTextPackIds,
  isBundledTextPack,
} from "./bundled";

describe("bundled packs", () => {
  it("bundles the four default layouts", () => {
    expect(bundledLayoutIds()).toEqual([
      "hafs-tanzil-unicode",
      "hafs-madani-unicode",
      "warsh-azraq-qud-unicode",
      "warsh-azraq-madani-unicode",
    ]);
  });

  it("derives text packs from bundled layouts", () => {
    const text = bundledTextPackIds();
    expect(text).toHaveLength(4);
    expect(text).toContain("hafs-tanzil-604");
    expect(text).toContain("warsh-v30-604");
  });

  it("derives deduplicated font packs", () => {
    expect(bundledFontPackIds().sort()).toEqual([
      "ayah-quran-2",
      "hafs-text",
      "warsh-text",
    ]);
  });

  it("treats an unregistered pack as not bundled", () => {
    expect(isBundledTextPack("qalun-v30-604")).toBe(false);
  });
});
