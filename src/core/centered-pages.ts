/** Pages whose body is centred below the surah header. */
export const CENTERED_PAGES_VERTICAL = [1, 2] as const;

/** Pages whose lines are centred horizontally (short surahs and the ends). */
export const CENTERED_PAGES_HORIZONTAL = [1, 2, 602, 603, 604] as const;

const vertical = new Set<number>(CENTERED_PAGES_VERTICAL);
const horizontal = new Set<number>(CENTERED_PAGES_HORIZONTAL);

export function isVerticallyCenteredPage(page: number): boolean {
  return vertical.has(page);
}

export function isHorizontallyCenteredPage(page: number): boolean {
  return horizontal.has(page);
}
