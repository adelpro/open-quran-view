import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import type { PackIndex } from "../core/packs";
import {
  defaultFontVariant,
  getTextFontFamily,
  listFontVariants,
} from "./index";
import { getLayout, getOrnamentStyle } from "./layouts";

function index(packId: string): PackIndex {
  return JSON.parse(
    readFileSync(`src/data/packs/text/${packId}/index.json`, "utf8"),
  ) as PackIndex;
}

type Edition = {
  layout: string;
  pack: string;
  riwaya: string;
  textEdition: string;
  ayahSpace: string;
  ayahCount: number;
  ornament: string;
  font: string;
};

const EDITIONS: Edition[] = [
  {
    layout: "qalun-madani-unicode",
    pack: "qalun-v30-604",
    riwaya: "qalun",
    textEdition: "kfgqpc-qalun-v30",
    ayahSpace: "qalun-6214",
    ayahCount: 6214,
    ornament: "mushaf-qalon",
    font: "qalun-text",
  },
  {
    layout: "susi-madani-unicode",
    pack: "susi-v30-604",
    riwaya: "susi",
    textEdition: "kfgqpc-susi-v30",
    ayahSpace: "susi-6218",
    ayahCount: 6218,
    ornament: "mushaf-sousi",
    font: "susi-text",
  },
  {
    layout: "shubah-madani-unicode",
    pack: "shubah-v30-604",
    riwaya: "shubah",
    textEdition: "kfgqpc-shubah-v30",
    ayahSpace: "shubah-6236",
    ayahCount: 6236,
    ornament: "mushaf-shubah",
    font: "shubah-text",
  },
  {
    layout: "bazzi-madani-unicode",
    pack: "bazzi-v30-604",
    riwaya: "bazzi",
    textEdition: "kfgqpc-bazzi-v30",
    ayahSpace: "bazzi-6220",
    ayahCount: 6220,
    ornament: "none",
    font: "bazzi-text",
  },
  {
    layout: "duri-madani-unicode",
    pack: "duri-v20-604",
    riwaya: "duri",
    textEdition: "kfgqpc-duri-v20",
    ayahSpace: "duri-6217",
    ayahCount: 6217,
    ornament: "mushaf-douri",
    font: "duri-text",
  },
];

describe.each(EDITIONS)("$layout", (edition) => {
  it("describes the printed edition", () => {
    const layout = getLayout(edition.layout)!;
    expect(layout).toMatchObject({
      riwaya: edition.riwaya,
      tariq: "default",
      encoding: "unicode",
      textEdition: edition.textEdition,
      print: "madani-604",
      ayahSpace: edition.ayahSpace,
      pageCount: 604,
      ayahCount: edition.ayahCount,
      ornamentStyle: edition.ornament,
      platforms: { web: true, rn: true },
    });
    expect(layout.tajweed).toBeUndefined();
    expect(layout.text.id).toBe(edition.pack);
    expect(layout.fonts.text.id).toBe(edition.font);
  });

  it("indexes its ayah space across 114 surahs", () => {
    const data = index(edition.pack);
    expect(data.ayahCount).toBe(edition.ayahCount);
    expect(data.pageCount).toBe(604);
    expect(data.surahs).toHaveLength(114);
    expect(data.surahs.reduce((total, surah) => total + surah.ayahCount, 0)).toBe(
      edition.ayahCount,
    );
    expect(data.versePages["1:1"]).toBe(1);
  });
});

it.each([
  ["qalun-madani-unicode", "KFGQPC Qalun V3"],
  ["duri-madani-unicode", "KFGQPC Douri Uthmanic Script"],
  ["susi-madani-unicode", "KFGQPC Susi V3"],
  ["shubah-madani-unicode", "KFGQPC Shubah V3"],
  ["bazzi-madani-unicode", "KFGQPC Bazzi V3"],
])("names the %s face before any fetch", (layout, family) => {
  expect(getTextFontFamily(layout)).toBe(family);
});

it("offers each bundled edition its printed face first plus complete fallbacks", () => {
  for (const edition of EDITIONS) {
    const options = listFontVariants(edition.layout);
    const expectedCount =
      edition.riwaya === "duri" || edition.riwaya === "shubah" ? 4 : 3;
    expect(options, edition.layout).toHaveLength(expectedCount);
    expect(options[0].family).toBe(getTextFontFamily(edition.layout));
    expect(defaultFontVariant(edition.layout)).toBe(options[0].id);
  }
});

it("numbers Duri ayat from its printed digits", () => {
  expect(index("duri-v20-604").versePages["1:7"]).toBe(1);
});

it("leaves Bazzi without an ornament frame", () => {
  expect(getOrnamentStyle("bazzi-madani-unicode")).toBeUndefined();
});

it("keeps Susi's split al-Mulk verse in its own space", () => {
  expect(index("susi-v30-604").surahs.find(({ surah }) => surah === 67)?.ayahCount).toBe(31);
});
