export const LONG_PRESS_MS = 500;
export const LONG_PRESS_MOVE_TOLERANCE = 8;

export type PointerPoint = { clientX: number; clientY: number };

export type LongPressDetector = {
  start(point: PointerPoint): void;
  move(point: PointerPoint): void;
  end(): void;
  didLongPress(): boolean;
};

export function createLongPressDetector(
  onLongPress: () => void,
  options: { delayMs?: number; moveTolerance?: number } = {},
): LongPressDetector {
  const delayMs = options.delayMs ?? LONG_PRESS_MS;
  const tolerance = options.moveTolerance ?? LONG_PRESS_MOVE_TOLERANCE;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let origin: PointerPoint | null = null;
  let fired = false;

  const cancelTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    origin = null;
  };

  return {
    start(point) {
      cancelTimer();
      fired = false;
      origin = { clientX: point.clientX, clientY: point.clientY };
      timer = setTimeout(() => {
        timer = null;
        origin = null;
        fired = true;
        onLongPress();
      }, delayMs);
    },
    move(point) {
      if (!origin) return;
      if (
        Math.hypot(point.clientX - origin.clientX, point.clientY - origin.clientY) >=
        tolerance
      ) {
        cancelTimer();
      }
    },
    end() {
      cancelTimer();
    },
    didLongPress() {
      return fired;
    },
  };
}
