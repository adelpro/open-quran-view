import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { LAYOUT_IDS, getLayout } from "../registry";
import type { Page } from "./types";
import { wordSegments } from "./word-tajweed";

const packs = join(process.cwd(), "src/data/packs");

function pageOne(layout: (typeof LAYOUT_IDS)[number]): Page {
  const id = getLayout(layout)!.text.id;
  return JSON.parse(readFileSync(join(packs, "text", id, "pages", "001.json"), "utf8")) as Page;
}

function fontManifest(layout: (typeof LAYOUT_IDS)[number]) {
  const id = getLayout(layout)!.fonts.text.id;
  return JSON.parse(readFileSync(join(packs, "fonts", id, "manifest.json"), "utf8")) as {
    variants: { id: string; coverage: { missing: string[] } }[];
  };
}

describe("one rendered page per layout", () => {
  for (const layout of LAYOUT_IDS) {
    it(`${layout}: page 1 loads, draws covered text, and colours where the pack has ahkam`, () => {
      const descriptor = getLayout(layout)!;
      const page = pageOne(layout);
      const words = page.lines.flatMap((line) => line.words).filter((w) => w.charType === "word");

      expect(page.pageNumber, layout).toBe(1);
      expect(words.length, layout).toBeGreaterThan(0);

      // No fallback face: every variant that may be selected covers the text.
      for (const variant of fontManifest(layout).variants) {
        expect(variant.coverage.missing, `${layout}/${variant.id}`).toEqual([]);
      }

      const annotated = words.filter((word) => (word.tajweed?.length ?? 0) > 0);
      // Only these two packs carry an ahkam layer. The printed twins and the
      // external riwayat store characters alone.
      const AHKAM_PACKS = new Set(["hafs-tanzil-604", "warsh-v30-604"]);
      if (!AHKAM_PACKS.has(descriptor.text.id)) {
        expect(annotated, layout).toEqual([]);
        return;
      }

      expect(annotated.length, layout).toBeGreaterThan(0);
      const coloured = annotated.flatMap((word) =>
        wordSegments(word, descriptor.ahkamPrecedence).filter((segment) => segment.color),
      );
      expect(coloured.length, layout).toBeGreaterThan(0);
    });
  }
});
