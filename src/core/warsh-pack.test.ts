import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { getLayout } from "../registry";
import type { Page, Word } from "./types";
import { TAJWEED_COLORS, WARSH_AHKAM_GROUPS, wordSegments } from "./word-tajweed";

const root = process.cwd();
const packDir = join(root, "src/data/packs/text/warsh-qud-604");
const fontDir = join(root, "src/data/packs/fonts/warsh-text");
const layout = getLayout("warsh-azraq-qud-unicode")!;

function read<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function pages(): Page[] {
  const dir = join(packDir, "pages");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => read<Page>(join(dir, file)));
}

const all = pages();
const manifest = read<{
  pack: string;
  public: boolean;
  totals: Record<string, number>;
  index: { sha256: string };
  pages: { path: string; sha256: string }[];
}>(join(packDir, "manifest.json"));
const provenance = read<{
  pack: string;
  generatedBy: string;
  inputs: { id: string; layer: string; sha256: string; [key: string]: unknown }[];
  outputs: Record<string, string>;
}>(join(packDir, "provenance.json"));

const wordEntries: Word[] = all.flatMap((page) => page.lines).flatMap((line) => line.words);
const words = wordEntries.filter((word) => word.charType === "word");
const letters = (value: string): string =>
  value.replace(/[^\u0621-\u063A\u0641-\u064A\u0671\u06D2]/gu, "");

describe("Warsh layout", () => {
  it("is its own riwaya, verse space and text pack", () => {
    expect(layout.riwaya).toBe("warsh");
    expect(layout.tariq).toBe("azraq");
    expect(layout.encoding).toBe("unicode");
    expect(layout.ayahSpace).toBe("warsh-6214");
    expect(layout.pageCount).toBe(604);
    expect(layout.ayahCount).toBe(6214);
    expect(layout.text.id).toBe("warsh-qud-604");
    expect(layout.fonts.text.id).toBe("warsh-text");
    expect(layout.fonts.ayah?.id).toBe("ayah-quran-2");
  });

  it("orders ahkam colour exactly as the Warsh profile does", () => {
    expect(layout.ahkamPrecedence).toEqual([
      "taqlil",
      "hamz",
      "lam_raa",
      "qalqalah",
      "iqlab",
      "ikhfa",
      "idgham",
      "ghunnah",
      "madd",
    ]);
    expect(Object.keys(WARSH_AHKAM_GROUPS)).toEqual(layout.ahkamPrecedence);
  });
});

describe("committed Warsh pack", () => {
  it("pins the printed grid and the corpus totals", () => {
    expect(manifest.pack).toBe("warsh-qud-604");
    expect(manifest.totals).toEqual({
      pages: 604,
      lines: 9046,
      textLines: 8819,
      words: 77425,
      ayahs: 6214,
    });
    expect(all).toHaveLength(604);
    expect(words).toHaveLength(77425);
    expect(wordEntries.filter((word) => word.charType === "end")).toHaveLength(6214);
  });

  it("stays private until the corpus licence is resolved", () => {
    expect(manifest.public).toBe(false);
  });

  it("carries a header per surah and a basmala on every surah but At-Tawbah", () => {
    const lines = all.flatMap((page) => page.lines);
    const headers = lines.filter((line) => line.lineType === "header");
    const bismillah = lines.filter((line) => line.lineType === "bismillah");
    expect(headers).toHaveLength(114);
    expect(bismillah).toHaveLength(113);
    expect(headers.map((line) => line.surahNumber)).toEqual(
      Array.from({ length: 114 }, (_, index) => index + 1),
    );
    const atTawbah = all[186].lines;
    expect(atTawbah.some((line) => line.lineType === "header")).toBe(true);
    expect(atTawbah.some((line) => line.lineType === "bismillah")).toBe(false);
  });

  it("keeps Al-Fatiha's ayah 1 free of the basmala row", () => {
    const first = words.filter((word) => word.surah === 1 && word.verse === 1);
    expect(first).toHaveLength(4);
    // The Warsh corpus writes العالمين without the alef, which is the reading
    // itself, not a defect: the published Warsh text spells it العلمين.
    expect(letters(first.map((word) => word.text).join(" "))).toBe(
      letters("الحمد" + " " + "لله" + " " + "رب" + " " + "العلمين"),
    );
  });

  it("keeps every ahkam run inside its word", { timeout: 30_000 }, () => {
    let runs = 0;
    const annotated = new Set<string>();
    for (const word of words) {
      if (!word.tajweed) continue;
      const length = Array.from(word.text).length;
      let cursor = 0;
      for (const [start, end, rule] of word.tajweed) {
        expect(rule.length).toBeGreaterThan(0);
        expect(start).toBeGreaterThanOrEqual(cursor);
        expect(end).toBeGreaterThan(start);
        expect(end).toBeLessThanOrEqual(length);
        cursor = start;
        runs++;
      }
      annotated.add(`${word.surah}:${word.verse}`);
    }
    expect(runs).toBe(50_083);
    expect(annotated.size).toBe(6_136);
  });

  it("uses only the 31 pinned rules, each with a colour", () => {
    const rules = new Set<string>();
    for (const word of words) for (const [, , rule] of word.tajweed ?? []) rules.add(rule);
    expect(rules.size).toBe(31);
    for (const rule of rules) {
      if (rule === "ishmam") {
        // A rare lexical mark with no group and no colour.
        expect(TAJWEED_COLORS[rule]).toBeUndefined();
        continue;
      }
      expect(TAJWEED_COLORS[rule], rule).toBeTruthy();
    }
  });

  it("leaves ishmam uncoloured wherever it appears", () => {
    const carriers = words.filter((word) =>
      (word.tajweed ?? []).some(([, , rule]) => rule === "ishmam"),
    );
    expect(carriers.length).toBeGreaterThan(0);
    for (const word of carriers) {
      const segments = wordSegments(word, layout.ahkamPrecedence);
      for (const segment of segments) {
        if (segment.rule === "ishmam") expect(segment.color).toBeNull();
      }
    }
  });

  it("records every chunk hash in provenance", () => {
    expect(provenance.pack).toBe("warsh-qud-604");
    expect(provenance.generatedBy).toBe("scripts/build-warsh-pack.ts");
    expect(provenance.inputs.map((input) => input.layer)).toEqual([
      "text",
      "tajweed",
      "layout",
    ]);
    const ahkam = provenance.inputs[1];
    expect(ahkam.sha256).toBe(
      "52af8dd130d4ea90e6c2a4f34a1cc9cea6d826b93de008f291ddbdbc1a71846f",
    );
    expect(ahkam.phonemizer).toBe("3.0.5");
    expect(ahkam.tariq).toBe("al-azraq");
    expect(ahkam.canonDigest).toBe("cfd0519a9e2f1d4a190a84ea7f83709b");
    expect(ahkam.annotations).toBe(50_083);
    const grid = provenance.inputs[2];
    expect(grid.sha256).toBe(
      "45ee1b4f531060aeaca63e426f8ed3fcb8bcc991b0a0ea788d29bbb557b2e5f5",
    );
    expect(grid.memberSha256).toBe(
      "647c7b737fdcde4dff854e6d6b8eebabe4c8c8adb96f3a289f4b0ea2a51c59d8",
    );

    expect(Object.keys(provenance.outputs)).toHaveLength(605);
    expect(provenance.outputs["index.json"]).toBe(manifest.index.sha256);
    for (const file of manifest.pages) {
      expect(provenance.outputs[file.path], file.path).toBe(file.sha256);
    }
  });

  it("ships four faces, each covering every codepoint the text uses", () => {
    const fontPack = read<{
      default: string;
      variants: {
        id: string;
        coverage: { required: number; missing: string[] };
        selectable?: boolean;
      }[];
    }>(join(fontDir, "manifest.json"));

    const codepoints = new Set<string>();
    for (const word of words) {
      for (const character of Array.from(word.text)) codepoints.add(character);
    }
    expect(codepoints.size).toBe(62);

    // warsh-text draws both Warsh packs, so its faces are measured against the
    // union: the printed edition carries marks the QUD corpus does not.
    const printedDir = join(root, "src/data/packs/text/warsh-madani-print-604/pages");
    const required = new Set(codepoints);
    for (const file of readdirSync(printedDir).filter((file) => file.endsWith(".json"))) {
      const printed = read<Page>(join(printedDir, file));
      for (const line of printed.lines) {
        for (const word of line.words) {
          if (word.charType !== "word") continue;
          for (const character of Array.from(word.text)) required.add(character);
        }
      }
    }
    expect(required.size).toBe(67);

    expect(fontPack.default).toBe("kfgqpc-warsh");
    expect(fontPack.variants.map((variant) => variant.id)).toEqual([
      "kfgqpc-warsh",
      "amiri",
      "scheherazade-new",
      "noto-naskh-arabic",
    ]);
    for (const variant of fontPack.variants) {
      expect(variant.coverage.required, variant.id).toBe(required.size);
      expect(variant.coverage.missing, variant.id).toEqual([]);
      expect(variant.selectable, variant.id).toBe(true);
    }
  });
});

describe("Warsh ahkam precedence", () => {
  const word = (text: string, tajweed?: [number, number, string][]): Word => ({
    id: 1,
    position: 1,
    text,
    pageNumber: 1,
    charType: "word",
    surah: 1,
    verse: 1,
    ...(tajweed ? { tajweed } : {}),
  });

  it("lets the higher group win even when it is emitted first", () => {
    const segments = wordSegments(
      word("abcdef", [
        [0, 6, "madd_badal"],
        [2, 4, "taqlil"],
      ]),
      layout.ahkamPrecedence,
    );
    expect(segments.map((segment) => [segment.text, segment.rule])).toEqual([
      ["ab", "madd_badal"],
      ["cd", "taqlil"],
      ["ef", "madd_badal"],
    ]);
  });

  it("still lets the later range win inside one group", () => {
    const segments = wordSegments(
      word("abcde", [
        [0, 4, "madd_muttasil"],
        [2, 3, "madd_badal"],
      ]),
      layout.ahkamPrecedence,
    );
    expect(segments.map((segment) => segment.rule)).toEqual([
      "madd_muttasil",
      "madd_badal",
      "madd_muttasil",
      null,
    ]);
  });

  it("keeps the Hafs rule when no precedence is passed", () => {
    const segments = wordSegments(
      word("abcd", [
        [0, 3, "madd_2"],
        [1, 2, "iqlab"],
      ]),
    );
    expect(segments.map((segment) => [segment.text, segment.rule])).toEqual([
      ["a", "madd_2"],
      ["b", "iqlab"],
      ["c", "madd_2"],
      ["d", null],
    ]);
  });

  it("drops an ungrouped rule in favour of a grouped one", () => {
    const segments = wordSegments(
      word("abc", [
        [0, 1, "taqlil"],
        [1, 2, "ishmam"],
      ]),
      layout.ahkamPrecedence,
    );
    // ishmam has no group, so a grouped rule always outranks it when both
    // cover the same codepoint; on its own it colours nothing.
    expect(segments.map((segment) => segment.rule)).toEqual(["taqlil", "ishmam", null]);
    expect(segments[1].color).toBeNull();
  });
});
