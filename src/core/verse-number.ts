/**
 * Which digits an ayah number is drawn with.
 *
 * `auto` follows the host's locale, so a reader who configured Arabic or
 * Persian digits sees them in the marker without the app asking. The explicit
 * values pin one style when a caller needs it.
 */
export type NumberingSystem = "auto" | "arab" | "arabext" | "latn";

const FORMATTERS = new Map<NumberingSystem, Intl.NumberFormat>();

function formatterFor(numberingSystem: NumberingSystem): Intl.NumberFormat {
  const cached = FORMATTERS.get(numberingSystem);
  if (cached) return cached;

  let formatter: Intl.NumberFormat;
  try {
    formatter = new Intl.NumberFormat(
      undefined,
      numberingSystem === "auto" ? undefined : { numberingSystem },
    );
  } catch {
    // A host without the requested numbering system still gets a number.
    formatter = new Intl.NumberFormat();
  }
  FORMATTERS.set(numberingSystem, formatter);
  return formatter;
}

/** Formats an ayah number in the requested (or the system's) digits. */
export function formatVerseNumber(
  verse: number,
  numberingSystem: NumberingSystem = "auto",
): string {
  return formatterFor(numberingSystem).format(verse);
}
