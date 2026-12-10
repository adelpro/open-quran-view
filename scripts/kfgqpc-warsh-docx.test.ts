import { existsSync, readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { parseKfgqpcDocx } from "./kfgqpc-docx";

const XML = process.env.TEMP + "/opencode/warshdocx/word/document.xml";
const available = existsSync(XML);
const xml = available ? readFileSync(XML, "utf8") : "";

/**
 * The Warsh print writes the ayah number as a bare Arabic-Indic token, with no
 * U+06DD carrier. The structure parses cleanly — pages, lines, headers and word
 * counts all land — but the ayah numbers alone do not segment reliably: some
 * tokens are glued to the previous word and the counters drift in about half
 * the surahs. Any pack built from this text must take its ayah boundaries from
 * the corpus, not from these markers.
 */
describe.skipIf(!available)("King Fahd Warsh DOCX", () => {
  const docx = available ? parseKfgqpcDocx(xml, { markers: "digits" }) : { pages: [] };
  const lines = docx.pages.flatMap((p) => p.lines);
  const words = lines.flatMap((l) => l.words);

  it("has the printed shape", () => {
    expect(docx.pages).toHaveLength(604);
    expect(lines).toHaveLength(9046);
    expect(lines.filter((l) => l.kind === "header")).toHaveLength(114);
    expect(lines.filter((l) => l.kind === "bismillah")).toHaveLength(113);
    expect(lines.filter((l) => l.kind === "text")).toHaveLength(8819);
  });

  it("splits into the corpus word count", () => {
    expect(words.filter((w) => w.kind === "word")).toHaveLength(77425);
  });
});
