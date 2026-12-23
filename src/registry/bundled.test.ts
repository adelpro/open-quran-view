import { describe, expect, it } from "vitest";
import {
  bundledFontPackIds,
  bundledLayoutIds,
  bundledTextPackIds,
  isBundledTextPack,
} from "./bundled";

describe("bundled packs", () => {
  it("bundles all nine layouts", () => {
    expect(bundledLayoutIds()).toEqual([
      "hafs-tanzil-unicode",
      "hafs-madani-unicode",
      "warsh-azraq-qud-unicode",
      "warsh-azraq-madani-unicode",
      "qalun-madani-unicode",
      "susi-madani-unicode",
      "shubah-madani-unicode",
      "bazzi-madani-unicode",
      "duri-madani-unicode",
    ]);
  });

  it("derives text packs from bundled layouts", () => {
    const text = bundledTextPackIds();
    expect(text).toHaveLength(9);
    expect(text).toContain("hafs-tanzil-604");
    expect(text).toContain("warsh-v30-604");
    expect(text).toContain("qalun-v30-604");
    expect(text).toContain("duri-v20-604");
    expect(text).toContain("susi-v30-604");
    expect(text).toContain("shubah-v30-604");
    expect(text).toContain("bazzi-v30-604");
  });

  it("derives deduplicated font packs", () => {
    expect(bundledFontPackIds().sort()).toEqual([
      "ayah-quran-2",
      "bazzi-text",
      "duri-text",
      "hafs-text",
      "qalun-text",
      "shubah-text",
      "susi-text",
      "warsh-text",
    ]);
  });

  it("treats an unregistered pack as not bundled", () => {
    expect(isBundledTextPack("unregistered-pack-604")).toBe(false);
  });
});
