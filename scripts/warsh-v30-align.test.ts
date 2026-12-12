import { describe, expect, it } from "vitest";
import { alignAyah, type AhkamWord } from "./warsh-v30-align";

const word = (text: string, ranges: AhkamWord["ranges"] = []): AhkamWord => ({ text, ranges });

describe("alignAyah", () => {
  it("keeps text and ranges when the two editions split the ayat the same way", () => {
    const v30 = ["وَتَفَقَّدَ", "ࡰ۬لطَّيْرَ"];
    const out = alignAyah([word("وَتَفَقَّدَ"), word("اَ۬لطَّيْرَ", [[0, 2, "madd_leen"]])], v30);
    expect(out.map((w) => w.text)).toEqual(v30);
    expect(out[1].ranges).toEqual([[0, 2, "madd_leen"]]);
  });

  it("moves a range from a merged word onto the half that holds its letters", () => {
    // 27:20 — the printed V30 splits «مَالِے» into «مَا» + «لِے». The first
    // range covers the alef, the second the lām and the yāʾ.
    const text = "مَالِے";
    const alef = [...text].indexOf("ا");
    const lam = [...text].indexOf("ل");
    const out = alignAyah([word(text, [[alef, alef + 1, "madd_badal"], [lam, text.length, "madd_silah"]])], ["مَا", "لِے"]);
    expect(out.map((w) => w.text)).toEqual(["مَا", "لِے"]);
    expect(out[0].ranges).toEqual([[2, 3, "madd_badal"]]);
    expect(out[1].ranges).toEqual([[0, 3, "madd_silah"]]);
  });

  it("aligns the hamza seat change without moving the range", () => {
    // 2:139 — V21 writes «آٰ», V30 writes «آٓ».
    const v30 = ["آٓنتُمُۥٓ"];
    const out = alignAyah([word("آٰنتُمُۥٓ", [[0, 3, "ibdal_hamza"]])], ["آٓنتُمُۥٓ"]);
    expect(out[0].text).toBe(v30[0]);
    expect(out[0].ranges).toEqual([[0, 2, "ibdal_hamza"]]);
  });

  it("keeps a range that holds only marks attached to its letter", () => {
    const text = "مَالِے";
    const kasra = [...text].indexOf("ِ");
    const out = alignAyah([word(text, [[kasra, kasra + 1, "ghunnah"]])], ["مَا", "لِے"]);
    expect(out[0].ranges).toEqual([]);
    expect(out[1].ranges).toEqual([[0, 2, "ghunnah"]]);
  });

  it("refuses an ayah whose letters differ, instead of guessing", () => {
    expect(() => alignAyah([word("كَتَبَ")], ["كَذَبَ"])).toThrow(/letters differ/);
  });

  it("keeps a word with no incoming letters, with no ranges", () => {
    const out = alignAyah([word("مَا", [[0, 2, "madd_badal"]])], ["مَا", "لِے"]);
    expect(out).toEqual([{ text: "مَا", ranges: [[0, 2, "madd_badal"]] }, { text: "لِے", ranges: [] }]);
  });
});

