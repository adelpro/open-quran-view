import { createHash } from "crypto";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { parseKfgqpcDocx } from "../../scripts/kfgqpc-docx";
import type { Surah } from "./types";

const root = process.cwd();
const meta = join(root, "src/data/metadata");
const surahs = JSON.parse(readFileSync(join(meta, "surahs.json"), "utf8")) as Surah[];
const index = JSON.parse(
  readFileSync(join(root, "src/data/packs/text/hafs-tanzil-604/index.json"), "utf8"),
) as { surahs: { surah: number; startPage: number; endPage: number; ayahCount: number }[] };

const XML = process.env.TEMP + "/opencode/hafszip/docx/word/document.xml";
const available = existsSync(XML);

describe("committed surah metadata", () => {
  it("lists all 114 surahs in order", () => {
    expect(surahs).toHaveLength(114);
    expect(surahs.map((surah) => surah.id)).toEqual(
      Array.from({ length: 114 }, (_, index) => index + 1),
    );
    for (const surah of surahs) {
      expect(surah.nameArabic.length, `surah ${surah.id}`).toBeGreaterThan(0);
      expect(surah.nameSimple.length, `surah ${surah.id}`).toBeGreaterThan(0);
    }
  });

  it("takes page spans and ayah counts from the shipped pack", () => {
    for (const [i, surah] of surahs.entries()) {
      const span = index.surahs[i];
      expect(span.surah, surah.nameSimple).toBe(surah.id);
      expect(surah.pages, surah.nameSimple).toEqual([span.startPage, span.endPage]);
      expect(surah.versesCount, surah.nameSimple).toBe(span.ayahCount);
    }
  });

  it("prints a basmala before every surah except Al-Fatihah and At-Tawbah", () => {
    for (const surah of surahs) {
      expect(surah.bismillahPre, surah.nameSimple).toBe(surah.id !== 1 && surah.id !== 9);
    }
  });

  it("records where the names and spans came from", () => {
    const provenance = JSON.parse(readFileSync(join(meta, "provenance.json"), "utf8")) as {
      generatedBy: string;
      inputs: { id: string; sha256: string }[];
      staticFields: string[];
    };
    expect(provenance.generatedBy).toBe("scripts/build-metadata.ts");
    expect(provenance.inputs.map((input) => input.id)).toEqual(["headers", "index"]);
    expect(provenance.inputs[0].sha256).toBe(
      "6e54d8811c82d586fadc1558fede6170954508ec2456db52fe545646d6515676",
    );
    const indexSha = createHash("sha256")
      .update(readFileSync(join(root, "src/data/packs/text/hafs-tanzil-604/index.json")))
      .digest("hex");
    expect(provenance.inputs[1].sha256).toBe(indexSha);
    expect(provenance.staticFields).toEqual([
      "nameSimple",
      "nameComplex",
      "revelationPlace",
      "revelationOrder",
    ]);
  });
});

describe.skipIf(!available)("surah names from the printed headers", () => {
  it("uses the 114 DOCX header names", () => {
    const docx = parseKfgqpcDocx(readFileSync(XML, "utf8"));
    const headers = docx.pages
      .flatMap((page) => page.lines)
      .filter((line) => line.kind === "header")
      .map((line) => line.text!);
    expect(headers).toHaveLength(114);
    const name = (text: string) =>
      text
        .replace(/^\u0633\u064F\u0648\u0631\u064E\u0629\u064F\s*/, "")
        .replace(/\u0640/g, "")
        .normalize("NFC")
        .replace(/[\u0610-\u061A\u064B-\u0652\u0656-\u065F\u0670\u06D6-\u06ED]/g, "")
        .normalize("NFC")
        .trim();
    expect(surahs.map((surah) => surah.nameArabic)).toEqual(headers.map(name));
  });
});
