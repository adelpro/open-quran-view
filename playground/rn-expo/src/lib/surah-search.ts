export type SurahListItem = {
  id: number;
  nameArabic: string;
  nameSimple: string;
  versesCount: number;
  startPage: number;
};

const ARABIC_MARKS =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/**
 * Folds Arabic and Latin names to one comparable form: no diacritics, no
 * tatweel, unified alef/hamza/taa-marbuta/alef-maqsura, no spaces or
 * punctuation, lowercase Latin.
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(ARABIC_MARKS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function withoutArticle(value: string): string {
  return value.startsWith("ال") ? value.slice(2) : value;
}

/**
 * Filters the surah list by Arabic name, transliteration or surah number.
 * An empty query keeps every row.
 */
export function filterSurahs(
  surahs: SurahListItem[],
  query: string,
): SurahListItem[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return surahs;

  if (/^\d+$/.test(normalized)) {
    return surahs.filter((surah) => String(surah.id) === normalized);
  }

  const queryBare = withoutArticle(normalized);
  return surahs.filter((surah) => {
    const arabic = normalizeSearchText(surah.nameArabic);
    const latin = normalizeSearchText(surah.nameSimple);
    return (
      arabic.includes(normalized) ||
      withoutArticle(arabic).includes(queryBare) ||
      latin.includes(normalized)
    );
  });
}
