import { describe, expect, it } from "vitest";
import {
  parseQfTajweed,
  QfMarkupError,
  unescapeQfEntities,
  validateParsedWord,
  type QfRun,
} from "./qf-tajweed-markup";

const parse = (raw: string) => parseQfTajweed(raw);

const code = (raw: string) => {
  try {
    parse(raw);
  } catch (error) {
    if (error instanceof QfMarkupError) return error.code;
    throw error;
  }
  throw new Error(`expected ${JSON.stringify(raw)} to be rejected`);
};

const runs = (value: QfRun[]): [number, number, string][] =>
  value.map((run) => [run.start, run.end, run.rule]);

describe("unescapeQfEntities", () => {
  it("decodes the three entities the API escapes", () => {
    expect(unescapeQfEntities("a&lt;b&gt;c&amp;d")).toBe("a<b>c&d");
  });

  it("leaves an entity it does not know alone", () => {
    expect(unescapeQfEntities("a&nbsp;b&#39;c")).toBe("a&nbsp;b&#39;c");
  });

  it("decodes once, so an escaped entity stays escaped", () => {
    expect(unescapeQfEntities("&amp;lt;")).toBe("&lt;");
  });
});

describe("parseQfTajweed", () => {
  it("returns plain text with no runs", () => {
    expect(parse("ٱلْحَمْدُ")).toEqual({
      text: "ٱلْحَمْدُ",
      ranges: [],
      hints: {},
      stripped: [],
      depth: 0,
    });
  });

  it("records a run as half-open codepoint offsets", () => {
    expect(runs(parse("<rule class=ghunnah>نَّ</rule>م").ranges)).toEqual([
      [0, 3, "ghunnah"],
    ]);
  });

  it("keeps the outer rule on both sides of a nested run", () => {
    const parsed = parse(
      "<rule class=madda_normal>ا<rule class=ghunnah>نّ</rule>ب</rule>",
    );
    expect(parsed.text).toBe("انّب");
    expect(parsed.depth).toBe(2);
    expect(runs(parsed.ranges)).toEqual([
      [0, 1, "madda_normal"],
      [1, 3, "ghunnah"],
      [3, 4, "madda_normal"],
    ]);
  });

  it("lets a nested rule that covers the whole outer range win", () => {
    const parsed = parse(
      "<rule class=madda_normal><rule class=ghunnah>نّ</rule></rule>",
    );
    expect(runs(parsed.ranges)).toEqual([[0, 2, "ghunnah"]]);
  });

  it("counts and drops custom-alef-maksora instead of colouring it", () => {
    const parsed = parse(
      "ذ<rule class=madda_normal><rule class=custom-alef-maksora>ٰ</rule></rule>لِكَ",
    );
    expect(parsed.text).toBe("ذٰلِكَ");
    expect(runs(parsed.ranges)).toEqual([[1, 2, "madda_normal"]]);
    expect(parsed.hints).toEqual({ "custom-alef-maksora": 1 });
  });

  it("counts codepoints, not UTF-16 units", () => {
    const parsed = parse("😀<rule class=ghunnah>ن</rule>");
    expect(parsed.text).toBe("😀ن");
    expect(runs(parsed.ranges)).toEqual([[1, 2, "ghunnah"]]);
  });

  it("decodes an entity before applying the ASCII guard", () => {
    try {
      parse("بَ&lt;");
    } catch (error) {
      expect(error).toBeInstanceOf(QfMarkupError);
      expect((error as QfMarkupError).code).toBe("ascii");
      expect((error as QfMarkupError).detail).toBe("بَ<");
    }
  });

  it("records an unquoted class name verbatim", () => {
    expect(runs(parse("<rule class=madda_obligatory_mottasel>ا</rule>").ranges)).toEqual([
      [0, 1, "madda_obligatory_mottasel"],
    ]);
  });

  it("rejects a word whose text is empty", () => {
    expect(code("")).toBe("empty-text");
    expect(code("<rule class=ghunnah></rule>")).toBe("empty-text");
  });

  it("rejects a word whose text contains ASCII", () => {
    expect(code("فۡتَرَ&gt;ٮٰهُ")).toBe("ascii");
    expect(code("abc")).toBe("ascii");
  });

  it("rejects a word whose text contains a space", () => {
    expect(code("بِسْمِ ٱللَّهِ")).toBe("space");
  });

  it("drops ASCII instead of rejecting when asked, and reports it", () => {
    const parsed = parseQfTajweed("فۡتَرَ&gt;ٮٰهُ", { stripAscii: true });
    expect(parsed.text).toBe("فۡتَرَٮٰهُ");
    expect(parsed.stripped).toEqual([">"]);
  });

  it("keeps offsets valid over the text it returns when ASCII is dropped", () => {
    const parsed = parseQfTajweed("<rule class=ghunnah>ن</rule>>م", {
      stripAscii: true,
    });
    expect(parsed.text).toBe("نم");
    expect(runs(parsed.ranges)).toEqual([[0, 1, "ghunnah"]]);
  });

  it("rejects an orphan close tag", () => {
    expect(code("نّ</rule>")).toBe("orphan-close");
  });

  it("rejects an unclosed open tag", () => {
    expect(code("<rule class=ghunnah>نّ")).toBe("unclosed-rule");
  });

  it("rejects a malformed open tag", () => {
    expect(code("<rule>نّ</rule>")).toBe("malformed-tag");
    expect(code('<rule class="ghunnah">نّ</rule>')).toBe("malformed-tag");
    expect(code("<rule class=ghunnah >نّ</rule>")).toBe("malformed-tag");
    expect(code("<rule class=two words>نّ</rule>")).toBe("malformed-tag");
  });

  it("rejects a rule the inventory does not know", () => {
    expect(code("<rule class=ikhfa_tanween>نّ</rule>")).toBe("unknown-rule");
  });

  it("rejects a bare angle bracket that does not open a tag", () => {
    expect(code("نّ<")).toBe("malformed-tag");
    expect(code("نّ</rul>")).toBe("malformed-tag");
  });

  it("names the offending detail on the error", () => {
    try {
      parse("فۡتَرَ&gt;ٮٰهُ");
    } catch (error) {
      expect(error).toBeInstanceOf(QfMarkupError);
      expect((error as QfMarkupError).detail).toContain(">");
    }
  });
});

describe("validateParsedWord", () => {
  const run = (start: number, end: number, rule: QfRun["rule"] = "ghunnah"): QfRun => ({
    start,
    end,
    rule,
  });

  it("accepts sorted runs that fit in the text", () => {
    expect(() => validateParsedWord("نّم", [run(0, 2)])).not.toThrow();
  });

  it("rejects a run that ends past the word", () => {
    expect(() => validateParsedWord("نّم", [run(0, 4)])).toThrow(/outside/);
  });

  it("rejects an empty run", () => {
    expect(() => validateParsedWord("نّم", [run(1, 1)])).toThrow(/outside/);
  });

  it("rejects overlapping runs", () => {
    expect(() => validateParsedWord("نّم", [run(0, 2), run(1, 3)])).toThrow(
      /overlap/,
    );
  });
});
