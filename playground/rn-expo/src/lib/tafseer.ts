export type WordTafseer = {
  text: string;
  tafseer: string;
  verse: number;
  surah: number;
  /** Absent in the shipped dataset: the `surah:ayah:position` key carries it. */
  position?: number;
};

export type VerseTafseer = {
  tafseer: string;
  verse: number;
  surah: number;
};

/**
 * Dataset shape: `surah:ayah` holds the full ayah tafsir,
 * `surah:ayah:position` the per-word tafsir.
 */
export type TafseerMap = Record<string, WordTafseer | VerseTafseer>;

export type TafsirWord = {
  surahNumber: number;
  ayahNumber: number;
  position: number;
  text: string;
  charType: string;
};

export type SelectedTafseer = {
  kind: "word" | "verse";
  tafseer: string;
  verse: number;
  surah: number;
  position?: number;
  /** The word as the page draws it; only present for word tafsir. */
  text?: string;
};

function verseEntry(
  entry: WordTafseer | VerseTafseer | undefined,
): SelectedTafseer | null {
  if (!entry) return null;
  return {
    kind: "verse",
    tafseer: entry.tafseer,
    verse: entry.verse,
    surah: entry.surah,
  };
}

/**
 * Chooses what a tap opens. An ayah marker always opens the full ayah; a word
 * opens its own entry when per-word mode is on, and the ayah otherwise. A
 * missing word entry falls back to the ayah rather than doing nothing.
 */
export function selectTafsir(
  map: TafseerMap,
  word: TafsirWord,
  perWord: boolean,
): SelectedTafseer | null {
  const verseKey = `${word.surahNumber}:${word.ayahNumber}`;

  if (word.charType === "end") {
    return verseEntry(map[verseKey]);
  }
  if (word.charType !== "word") return null;

  if (perWord) {
    const entry = map[`${verseKey}:${word.position}`];
    if (entry && "text" in entry) {
      return {
        kind: "word",
        tafseer: entry.tafseer,
        verse: entry.verse,
        surah: entry.surah,
        position: word.position,
        text: word.text || entry.text,
      };
    }
  }

  return verseEntry(map[verseKey]);
}
