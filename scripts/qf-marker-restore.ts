import { validateParsedWord, type QfRun } from "./qf-tajweed-markup";
import type { QfPageResponse } from "./qf-api";

export const DIGITS_ONLY = /^[\u0660-\u0669]+$/;
export const SAJDAH_MARK = "\u06E9";

/** The text and runs a word will ship with, keyed by API word id. */
export type SlotPlan = { text: string; ranges: QfRun[] };

export type MarkerCorrection = {
  ayah: string;
  /** Position of the word the stray token was joined to. */
  position: number;
  token: string;
  marker: string;
};

/**
 * The API calls the last entry of every ayah `end`, but the tajweed field does
 * not always put the ayah number there. In 17 ayahs of the 604-page mushaf the
 * slot holds the last word (8:6, 37:130) or the sajdah sign (15 ayahs); the
 * number is still in `text_uthmani`, on the same slot.
 *
 * So the marker text always comes from `text_uthmani`, and the token the
 * tajweed field left behind moves back onto the previous word of the ayah: a
 * sajdah sign joins without a space, a word joins with one. The token keeps
 * its parsed runs, translated by the join offset, so the ranges still describe
 * the text that ships in the pack.
 *
 * Anything else - a non-numeric `text_uthmani` marker, or a stray token with
 * no word to join - throws instead of guessing.
 */
export function restoreMarkers(
  response: QfPageResponse,
  pageNumber: number,
  plans: Map<number, SlotPlan>,
  corrections: MarkerCorrection[] = [],
): MarkerCorrection[] {
  for (const verse of response.verses) {
    const slots = verse.words.filter((word) => word.page_number === pageNumber);
    const end = slots[slots.length - 1];
    if (!end || end.char_type_name !== "end") continue;

    const plan = plans.get(end.id);
    if (!plan || DIGITS_ONLY.test(plan.text)) continue;

    const marker = String(end.text_uthmani ?? "");
    if (!DIGITS_ONLY.test(marker)) {
      throw new Error(
        `${verse.verse_key}: the end slot carries neither a number nor a usable ` +
          `text_uthmani number (${JSON.stringify({ tajweed: plan.text, uthmani: marker })})`,
      );
    }

    const previous = slots[slots.length - 2];
    const previousPlan = previous ? plans.get(previous.id) : undefined;
    if (!previousPlan) {
      throw new Error(
        `${verse.verse_key}: the token in the marker slot has no word to join on page ${pageNumber}`,
      );
    }

    const separator = plan.text === SAJDAH_MARK ? "" : " ";
    const shift =
      Array.from(previousPlan.text).length + Array.from(separator).length;
    const text = previousPlan.text + separator + plan.text;
    const ranges = [
      ...previousPlan.ranges,
      ...plan.ranges.map((run) => ({
        ...run,
        start: run.start + shift,
        end: run.end + shift,
      })),
    ];
    validateParsedWord(text, ranges);

    plans.set(previous.id, { text, ranges });
    plans.set(end.id, { text: marker, ranges: [] });
    corrections.push({
      ayah: verse.verse_key,
      position: previous.position,
      token: plan.text,
      marker,
    });
  }
  return corrections;
}
