import { describe, expect, it } from "vitest";
import { selectTafsir, type TafseerMap, type TafsirWord } from "../tafseer";

const map: TafseerMap = {
  "2:255": { tafseer: "ayah", verse: 255, surah: 2 },
  // The real dataset does not store `position` on word entries; the key
  // carries it. Keep the fixture honest so the guard cannot rely on it.
  "2:255:1": {
    text: "الله",
    tafseer: "word",
    verse: 255,
    surah: 2,
  },
};

const word = (overrides: Partial<TafsirWord> = {}): TafsirWord => ({
  surahNumber: 2,
  ayahNumber: 255,
  position: 1,
  text: "ٱللَّهُ",
  charType: "word",
  ...overrides,
});

describe("selectTafsir", () => {
  it("opens the ayah tafsir for an ayah marker", () => {
    const selected = selectTafsir(map, word({ charType: "end" }), true);
    expect(selected).toMatchObject({ kind: "verse", tafseer: "ayah" });
  });

  it("opens the word tafsir when per-word mode is on", () => {
    const selected = selectTafsir(map, word(), true);
    expect(selected).toMatchObject({
      kind: "word",
      tafseer: "word",
      position: 1,
      text: "ٱللَّهُ",
    });
  });

  it("opens the ayah tafsir when per-word mode is off", () => {
    expect(selectTafsir(map, word(), false)).toMatchObject({
      kind: "verse",
      tafseer: "ayah",
    });
  });

  it("falls back to the ayah when the word has no entry", () => {
    expect(selectTafsir(map, word({ position: 9 }), true)).toMatchObject({
      kind: "verse",
      tafseer: "ayah",
    });
  });

  it("returns null when nothing matches", () => {
    expect(
      selectTafsir(map, word({ charType: "end", surahNumber: 9 }), true),
    ).toBeNull();
  });
});
