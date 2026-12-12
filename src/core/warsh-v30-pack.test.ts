import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { getLayout } from "../registry";
import type { Page, Word } from "./types";

const root = process.cwd();
const read = <T,>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const packs = {
  ahkam: join(root, "src/data/packs/text/warsh-v30-604"),
  print: join(root, "src/data/packs/text/warsh-v30-print-604"),
};
const fontDir = join(root, "src/data/packs/fonts/warsh-text");

const pages = (dir: string): Page[] =>
  readdirSync(join(dir, "pages"))
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => read<Page>(join(dir, "pages", file)));

const ahkamPages = pages(packs.ahkam);
const printPages = pages(packs.print);
const manifest = (dir: string) =>
  read<{ pack: string; public: boolean; totals: Record<string, number> }>(join(dir, "manifest.json"));
const wordsOf = (all: Page[]): Word[] =>
  all.flatMap((page) => page.lines).flatMap((line) => line.words);

describe("Warsh layouts after the V30 migration", () => {
  it("keeps the pair and its ids, both on the rebuilt edition", () => {
    const ahkam = getLayout("warsh-azraq-qud-unicode")!;
    const print = getLayout("warsh-azraq-madani-unicode")!;
    for (const layout of [ahkam, print]) {
      expect(layout.riwaya).toBe("warsh");
      expect(layout.tariq).toBe("azraq");
      expect(layout.textEdition).toBe("kfgqpc-warsh-v30");
      expect(layout.fonts.text.id).toBe("warsh-text");
      expect(layout.ayahSpace).toBe("warsh-6214");
    }
    expect(ahkam.text.id).toBe("warsh-v30-604");
    expect(print.text.id).toBe("warsh-v30-print-604");
  });

  it("carries ahkam on one and not the other, as the Hafs pair does", () => {
    expect(getLayout("warsh-azraq-qud-unicode")!.ahkamPrecedence?.[0]).toBe("taqlil");
    expect(getLayout("warsh-azraq-madani-unicode")!.ahkamPrecedence).toBeUndefined();
  });
});

describe("committed Warsh V30 packs", () => {
  const totals = { pages: 604, lines: 9046, textLines: 8819, words: 77427, ayahs: 6214 };

  it("pins the grid on both twins", () => {
    for (const dir of [packs.ahkam, packs.print]) {
      const entry = manifest(dir);
      expect(entry.public).toBe(true);
      expect(entry.totals).toEqual(totals);
    }
    expect(ahkamPages).toHaveLength(604);
    expect(printPages).toHaveLength(604);
  });

  it("splits the two words the edition splits, in both twins", () => {
    for (const all of [ahkamPages, printPages]) {
      const ayah = (key: string) =>
        wordsOf(all)
          .filter((word) => `${word.surah}:${word.verse}` === key)
          .map((word) => word.text);
      expect(ayah("27:20").slice(3, 5)).toEqual(["مَا", "لِے"]);
      expect(ayah("36:21").slice(0, 2)).toEqual(["وَمَا", "لِيَ"]);
    }
  });

  it("keeps the 50,083 ranges on the ahkam twin and none on the printed one", () => {
    const ranged = wordsOf(ahkamPages).filter((word) => word.tajweed?.length);
    expect(ranged.reduce((total, word) => total + word.tajweed!.length, 0)).toBe(50083);
    expect(wordsOf(printPages).some((word) => word.tajweed?.length)).toBe(false);
  });

  it("ships faces that all cover the text", () => {
    const font = read<{
      default: string;
      variants: { id: string; coverage: { required: number; present: number; missing: string[] } }[];
    }>(join(fontDir, "manifest.json"));
    expect(font.default).toBe("kfgqpc-warsh-v30");
    expect(font.variants.map((variant) => variant.id)).toEqual([
      "kfgqpc-warsh-v30",
      "scheherazade-new",
      "noto-naskh-arabic",
    ]);
    for (const face of font.variants) {
      expect(face.coverage.missing).toEqual([]);
      expect(face.coverage.present).toBe(face.coverage.required);
    }
  });
});
