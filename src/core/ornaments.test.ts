import { createHash } from "crypto";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";
import { formatVerseNumber } from "./verse-number";
import {
  getAyahMarker,
  getSurahHeader,
  getOrnamentStyle,
  listOrnamentStyles,
} from "./index";

describe("formatVerseNumber", () => {
  it("pins the requested numbering system", () => {
    expect(formatVerseNumber(24, "latn")).toBe("24");
    expect(formatVerseNumber(24, "arab")).toBe("٢٤");
    expect(formatVerseNumber(24, "arabext")).toBe("۲۴");
  });

  it("accepts an explicit system locale result", () => {
    // Whatever the host configured, auto still returns a string.
    expect(formatVerseNumber(6243, "auto")).not.toBe("");
  });
});

describe("ornament styles", () => {
  it("ships all eight printed mushafs", () => {
    expect(listOrnamentStyles()).toHaveLength(8);
  });

  it("defaults every layout to its own printed mushaf", () => {
    expect(getOrnamentStyle("hafs-tanzil-unicode")).toBe(
      "mushaf-hafs-madinah-mumtaza",
    );
    expect(getOrnamentStyle("warsh-azraq-qud-unicode")).toBe("mushaf-warsh");
  });

  it("resolves a marker and a header for every style", () => {
    for (const style of listOrnamentStyles()) {
      const marker = getAyahMarker(style.id);
      const header = getSurahHeader(style.id);
      expect(marker, style.id).toBeDefined();
      expect(header, style.id).toBeDefined();
      expect(marker!.url).toMatch(/ayah-marker\.svg$/);
      expect(header!.url).toMatch(/surah-header\.svg$/);
      expect(marker!.slot[2]).toBeGreaterThan(0);
      expect(header!.slot[2]).toBeGreaterThan(0);
    }
  });

  it("returns undefined for an unknown style", () => {
    expect(getAyahMarker("no-such-style")).toBeUndefined();
    expect(getSurahHeader("no-such-style")).toBeUndefined();
  });

  it("matches the recorded sha256 for every vendored ornament", () => {
    const root = join(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "data",
      "assets",
      "quran-assets",
    );
    const sources = JSON.parse(
      readFileSync(join(root, "sources.json"), "utf-8"),
    ) as {
      files: { file: string; sha256: string }[];
    };
    expect(sources.files).toHaveLength(16);
    for (const entry of sources.files) {
      const bytes = readFileSync(join(root, entry.file));
      expect(
        createHash("sha256").update(bytes).digest("hex"),
        entry.file,
      ).toBe(entry.sha256);
    }
  });
});
