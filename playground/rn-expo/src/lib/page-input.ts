export type PageInputError = "empty" | "invalid" | "outOfRange" | null;

export type PageInputResult = {
  page: number | null;
  error: PageInputError;
};

/** Arabic-Indic (U+0660) and Eastern Arabic-Indic (U+06F0) digits to ASCII. */
export function normalizeDigits(input: string): string {
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => {
    const code = digit.charCodeAt(0);
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String.fromCharCode(code - base + 48);
  });
}

/**
 * Reads a typed page number without silently repairing it. Whitespace is
 * ignored, both Arabic digit sets are accepted, and anything that is not a
 * whole number in `1..pageCount` is reported instead of clamped, so a typo
 * never teleports the reader.
 */
export function parsePageInput(
  input: string,
  pageCount: number,
): PageInputResult {
  const compact = input.replace(/\s+/g, "");
  if (!compact) return { page: null, error: "empty" };

  const ascii = normalizeDigits(compact);
  if (!/^\d+$/.test(ascii)) return { page: null, error: "invalid" };

  const page = Number(ascii);
  if (!Number.isSafeInteger(page) || page < 1 || page > pageCount) {
    return { page: null, error: "outOfRange" };
  }
  return { page, error: null };
}
