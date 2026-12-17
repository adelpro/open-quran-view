import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { renderSourcesDoc } from "./data-sources-doc";

const packIds = readdirSync(join(process.cwd(), "src/data/packs/text"));
const doc = renderSourcesDoc(packIds);

describe("renderSourcesDoc", () => {
  it("lists every repository data directory", () => {
    expect(doc).toContain("(../src/data/packs/text/)");
    expect(doc).toContain("(../src/data/packs/fonts/)");
    expect(doc).toContain("(../src/data/metadata/)");
  });

  it("links each pack id to its committed directory and only existing pack files", () => {
    expect(doc).toContain("[`bazzi-v30-604`](../src/data/packs/text/bazzi-v30-604/)");
    expect(doc).toContain("(../src/data/packs/text/warsh-v30-604/provenance.json)");
    expect(doc).not.toContain("../src/data/packs/text/warsh-v30-print-604/provenance.json");
  });

  it("links primary upstream sources for text and fonts", () => {
    expect(doc).toContain("https://fonts.qurancomplex.gov.sa/files/fonts/hafs-3.0.zip");
    expect(doc).toContain("https://github.com/QUD-Technologies/quranic-phonemizer");
    expect(doc).toContain("https://raw.githubusercontent.com/google/fonts/main/ofl/scheherazadenew/ScheherazadeNew-Regular.ttf");
    expect(doc).toContain("(../src/data/packs/fonts/warsh-text/)");
  });

  it("is deterministic", () => {
    expect(renderSourcesDoc(packIds)).toBe(doc);
  });
});
