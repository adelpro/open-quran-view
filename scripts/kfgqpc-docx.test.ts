import { existsSync, readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { parseKfgqpcDocx } from "./kfgqpc-docx";

const XML = process.env.TEMP + "/opencode/hafszip/docx/word/document.xml";
const available = existsSync(XML);
const xml = available ? readFileSync(XML, "utf8") : "";

describe.skipIf(!available)("King Fahd Hafs DOCX", () => {
  const docx = available ? parseKfgqpcDocx(xml) : { pages: [] };
  const lines = docx.pages.flatMap((p) => p.lines);

  it("counts the printed grid", () => {
    expect(docx.pages).toHaveLength(604);
    expect(lines).toHaveLength(9046);
    expect(lines.filter((l) => l.kind === "header")).toHaveLength(114);
    // Surah 1's basmala is ayah 1, and Surah 9 has none: 112 printed lines.
    expect(lines.filter((l) => l.kind === "bismillah")).toHaveLength(112);
    expect(lines.filter((l) => l.kind === "text")).toHaveLength(8820);
  });

  it("ends every ayah with an end marker", () => {
    const ends = lines.flatMap((l) => l.words).filter((w) => w.kind === "end");
    expect(ends).toHaveLength(6236);
  });

  it("starts At-Tawbah's page 187 without a bismillah line", () => {
    const page = docx.pages[186];
    expect(page.lines.some((l) => l.kind === "header")).toBe(true);
    expect(page.lines.some((l) => l.kind === "bismillah")).toBe(false);
  });
});
