import { describe, it, expect, beforeEach } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { resolve } from "path";
import type { Mock } from "vitest";
import type { Page } from "./types";
import {
  buildWordRuns,
  clearTajweedCache,
  loadTajweed,
  TAJWEED_RULES,
  TAJWEED_COLORS,
  type TajweedRun,
} from "./tajweed";

const expectCoverage = (text: string, runs: TajweedRun[]) => {
  const segments = buildWordRuns(text, runs);
  expect(segments.map((s) => s.text).join("")).toBe(text);
  expect(segments.every((s) => s.text.length > 0)).toBe(true);
  const codepoints = segments.reduce((n, s) => n + Array.from(s.text).length, 0);
  expect(codepoints).toBe(Array.from(text).length);
  return segments;
};

describe("buildWordRuns", () => {
  it("returns one uncoloured segment when there are no runs", () => {
    expect(buildWordRuns("بِسْمِ", [])).toEqual([
      { text: "بِسْمِ", rule: null },
    ]);
  });

  it("splits at run boundaries without altering the text", () => {
    const segments = expectCoverage("بِسْمِ", [
      [0, 2, "hamzat_wasl"],
      [2, 6, "madd_2"],
    ]);
    expect(segments).toEqual([
      { text: "بِ", rule: "hamzat_wasl" },
      { text: "سْمِ", rule: "madd_2" },
    ]);
  });

  it("merges adjacent codepoints that share a rule", () => {
    const segments = expectCoverage("نَّعْبُدُ", [
      [0, 1, "ghunnah"],
      [1, 2, "ghunnah"],
      [2, 3, "ghunnah"],
      [3, 9, "madd_2"],
    ]);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toEqual({ text: "نَّ", rule: "ghunnah" });
    expect(segments[1]).toEqual({ text: "عْبُدُ", rule: "madd_2" });
  });

  it("keeps uncovered codepoints as uncoloured segments", () => {
    const segments = expectCoverage("قُلْ هُوَ", [[1, 3, "qalqalah"]]);
    expect(segments[0]).toEqual({ text: "ق", rule: null });
    expect(segments[1]).toEqual({ text: "ُل", rule: "qalqalah" });
    expect(segments[2]).toEqual({ text: "ْ هُوَ", rule: null });
  });

  it("clamps and drops runs that fall outside the word", () => {
    const segments = expectCoverage("قُلْ", [
      [-5, 2, "qalqalah"],
      [2, 99, "ghunnah"],
      [7, 9, "madd_2"],
      [3, 3, "ikhfa"],
    ]);
    expect(segments).toEqual([
      { text: "قُ", rule: "qalqalah" },
      { text: "لْ", rule: "ghunnah" },
    ]);
  });

  it("lets the narrower run win where runs overlap", () => {
    const segments = expectCoverage("قَالَ", [
      [0, 5, "madd_2"],
      [1, 2, "qalqalah"],
    ]);
    expect(segments).toEqual([
      { text: "ق", rule: "madd_2" },
      { text: "َ", rule: "qalqalah" },
      { text: "الَ", rule: "madd_2" },
    ]);
  });

  it("resolves equal-width overlap by the later run", () => {
    const segments = expectCoverage("مِنْ", [
      [0, 4, "ikhfa"],
      [0, 4, "ghunnah"],
    ]);
    expect(segments).toEqual([{ text: "مِنْ", rule: "ghunnah" }]);
  });
});

describe("tajweed palette", () => {
  it("defines a light and dark colour for every rule", () => {
    for (const rule of TAJWEED_RULES) {
      expect(TAJWEED_COLORS[rule]?.light).toMatch(/^#[0-9a-f]{6}$/i);
      expect(TAJWEED_COLORS[rule]?.dark).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("lists every rule id the two profiles use", () => {
    // 18 cpfair ids + 16 Quran Foundation ids that are spelled differently;
    // ghunnah and iqlab are shared, so the union is 34.
    expect(TAJWEED_RULES).toHaveLength(34);
    expect(new Set(TAJWEED_RULES).size).toBe(34);
    for (const rule of [
      "ham_wasl",
      "madda_normal",
      "madda_permissible",
      "madda_necessary",
      "idgham_wo_ghunnah",
      "ikhafa",
      "qalaqah",
      "laam_shamsiyah",
      "slnt",
    ]) {
      expect(TAJWEED_RULES).toContain(rule);
    }
  });
});

describe("loadTajweed", () => {
  beforeEach(() => {
    clearTajweedCache();
  });

  it("loads and caches the data once", async () => {
    const first = await loadTajweed();
    expect(first["1:1"]).toBeDefined();
    const second = await loadTajweed();
    expect(second).toBe(first);
    const calls = (globalThis.fetch as Mock).mock.calls.filter((c: unknown[]) =>
      String(c[0]).includes("tajweed.json"),
    );
    expect(calls).toHaveLength(1);
  });

  it("throws when the data cannot be fetched", async () => {
    (globalThis.fetch as Mock).mockImplementationOnce(() =>
      Promise.resolve({ ok: false, status: 404, statusText: "Not Found" }),
    );
    await expect(loadTajweed()).rejects.toThrow(/tajweed/i);
  });

  it("loads and caches each profile separately", async () => {
    const qf = await loadTajweed("hafs-qf-v1");
    const cpfair = await loadTajweed("hafs-cpfair-v1");
    expect(qf).not.toBe(cpfair);
    expect(await loadTajweed("hafs-qf-v1")).toBe(qf);

    const urls = (globalThis.fetch as Mock).mock.calls.map((call) =>
      String(call[0]),
    );
    expect(urls.filter((url) => url.endsWith("tajweed-qf.json"))).toHaveLength(1);
    expect(urls.filter((url) => url.endsWith("/tajweed.json"))).toHaveLength(1);
  });

  it("reports an unknown profile instead of falling back", async () => {
    await expect(loadTajweed("nope-v1")).rejects.toThrow(/profile/i);
  });
});

describe("committed tajweed data", () => {
  const root = resolve(process.cwd());
  const tajweed = JSON.parse(
    readFileSync(resolve(root, "src/data/tajweed/tajweed.json"), "utf8"),
  ) as Record<string, [number, TajweedRun[]][]>;
  const pagesDir = resolve(root, "src/data/packs/text/hafs-madani-604-unicode/pages");
  const pages = readdirSync(pagesDir)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => JSON.parse(readFileSync(resolve(pagesDir, file), "utf8")) as Page);

  const wordLengths = new Map<string, number>();
  const wordCount = new Map<string, number>();
  for (const page of pages) {
    for (const line of page.lines) {
      for (const word of line.words) {
        if (word.charType !== "word") continue;
        const key = `${word.surah}:${word.verse}`;
        wordLengths.set(`${key}:${word.position}`, Array.from(word.text).length);
        wordCount.set(key, (wordCount.get(key) ?? 0) + 1);
      }
    }
  }

  it("covers every annotated ayah", () => {
    expect(Object.keys(tajweed).length).toBe(6173);
  });

  it("keys every ayah as surah:verse and every position within the ayah", { timeout: 30_000 }, () => {
    for (const [key, words] of Object.entries(tajweed)) {
      expect(key).toMatch(/^\d+:\d+$/);
      expect(wordCount.get(key)).toBeGreaterThan(0);
      const positions = words.map(([position]) => position);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(new Set(positions).size).toBe(positions.length);
      for (const [position] of words) {
        expect(position).toBeGreaterThanOrEqual(1);
        expect(position).toBeLessThanOrEqual(wordCount.get(key)!);
      }
    }
  });

  it("keeps every run inside its word and non-overlapping", { timeout: 60_000 }, () => {
    let coloured = 0;
    for (const [key, words] of Object.entries(tajweed)) {
      for (const [position, runs] of words) {
        const length = wordLengths.get(`${key}:${position}`);
        expect(length, `missing word ${key}:${position}`).toBeGreaterThan(0);
        let cursor = 0;
        for (const [start, end, rule] of runs) {
          expect(TAJWEED_RULES).toContain(rule);
          expect(start).toBeGreaterThanOrEqual(cursor);
          expect(end).toBeGreaterThan(start);
          expect(end).toBeLessThanOrEqual(length!);
          cursor = end;
          coloured += end - start;
        }
      }
    }
    // 136,582 codepoints are marked upstream; 17,406 of those are the space in
    // a word join, because cross-word rules such as madd_munfasil span two
    // words. Nothing renders on a space, so the file stores 119,176.
    expect(coloured).toBe(119176);
  });
});
describe("committed QF tajweed data", () => {
  const root = resolve(process.cwd());
  const tajweed = JSON.parse(
    readFileSync(resolve(root, "src/data/tajweed/tajweed-qf.json"), "utf8"),
  ) as Record<string, [number, TajweedRun[]][]>;
  const packDir = resolve(root, "src/data/packs/text/hafs-madani-604-tajweed");
  const packIndex = JSON.parse(
    readFileSync(resolve(packDir, "index.json"), "utf8"),
  ) as { ayahCount: number };
  const pages = readdirSync(resolve(packDir, "pages"))
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map(
      (file) =>
        JSON.parse(readFileSync(resolve(packDir, "pages", file), "utf8")) as Page,
    );

  const wordTexts = new Map<string, string>();
  const wordCount = new Map<string, number>();
  for (const page of pages) {
    for (const line of page.lines) {
      for (const word of line.words) {
        const key = `${word.surah}:${word.verse}`;
        if (word.charType === "end") continue;
        wordTexts.set(`${key}:${word.position}`, word.text);
        wordCount.set(key, (wordCount.get(key) ?? 0) + 1);
      }
    }
  }

  it("covers 6,173 of the pack's 6,236 ayahs", () => {
    expect(packIndex.ayahCount).toBe(6236);
    // 63 ayahs carry no rule at all upstream, so the file stores only the
    // annotated ones - the same 6,173 the cpfair profile covers.
    expect(Object.keys(tajweed).length).toBe(6173);
  });

  it("keys every word position that exists in the pack", { timeout: 60_000 }, () => {
    for (const [key, words] of Object.entries(tajweed)) {
      expect(key).toMatch(/^\d+:\d+$/);
      expect(wordCount.get(key)).toBeGreaterThan(0);
      const positions = words.map(([position]) => position);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      for (const [position] of words) {
        expect(wordTexts.has(`${key}:${position}`)).toBe(true);
      }
    }
  });

  it("keeps every run inside its word and non-overlapping", { timeout: 60_000 }, () => {
    let coloured = 0;
    for (const [key, words] of Object.entries(tajweed)) {
      for (const [position, runs] of words) {
        const text = wordTexts.get(`${key}:${position}`);
        expect(text, `missing word ${key}:${position}`).toBeDefined();
        const length = Array.from(text!).length;
        let cursor = 0;
        for (const [start, end, rule] of runs) {
          expect(TAJWEED_RULES).toContain(rule);
          expect(start).toBeGreaterThanOrEqual(cursor);
          expect(end).toBeGreaterThan(start);
          expect(end).toBeLessThanOrEqual(length);
          cursor = end;
          coloured += end - start;
        }
      }
    }
    // Flattened runs cover 117,179 codepoints; nested rules are counted once.
    expect(coloured).toBe(117179);
  });

  it("matches the upstream runs for 2:7 word 9", () => {
    expect(wordTexts.get("2:7:9")).toBe("غِشَـٰوَةٌ‌ۖ");
    expect(tajweed["2:7"]).toContainEqual([
      9,
      [
        [4, 6, "madda_normal"],
        [8, 12, "idgham_ghunnah"],
      ],
    ]);
  });

  it("keeps the sanitised 32:3:3 word free of ASCII", () => {
    const text = wordTexts.get("32:3:3");
    expect(text).toBe("ٱفۡتَرَٮٰهُ‌ۚ");
    expect([...text].every((char) => char.codePointAt(0)! > 0x7f)).toBe(true);
    expect(tajweed["32:3"]).toContainEqual([3, [[0, 1, "ham_wasl"]]]);
  });

  it("allows exactly the two upstream boxes that contain a space", { timeout: 60_000 }, () => {
    // The API returns two printed words inside one word box for these two
    // positions. The space is upstream text, not a defect (the QPC pack has the
    // same box for 37:130), so it is kept verbatim; every other ASCII is
    // either rejected or explicitly pinned in the builder.
    const spaced = [...wordTexts.entries()]
      .filter(([, text]) => text.includes(" "))
      .map(([key]) => key)
      .sort();
    expect(spaced).toEqual(["37:130:3", "8:6:11"]);
  });

  it("only uses ids from the shared inventory", { timeout: 60_000 }, () => {
    const seen = new Set<string>();
    for (const words of Object.values(tajweed)) {
      for (const [, runs] of words) {
        for (const [, , rule] of runs) seen.add(rule);
      }
    }
    expect(seen.size).toBe(18);
    for (const rule of seen) expect(TAJWEED_RULES).toContain(rule);
  });
});
