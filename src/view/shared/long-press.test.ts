import { afterEach, describe, expect, it, vi } from "vitest";
import { createLongPressDetector } from "./long-press";

describe("createLongPressDetector", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("fires after 500 ms and reports didLongPress until the next start", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const detector = createLongPressDetector(onLongPress);
    detector.start({ clientX: 10, clientY: 10 });
    vi.advanceTimersByTime(499);
    expect(onLongPress).not.toHaveBeenCalled();
    expect(detector.didLongPress()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(detector.didLongPress()).toBe(true);
    detector.end();
    expect(detector.didLongPress()).toBe(true);
    detector.start({ clientX: 10, clientY: 10 });
    expect(detector.didLongPress()).toBe(false);
  });

  it("reads coordinates from prototype getters like DOM events", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const detector = createLongPressDetector(onLongPress);
    class PointLike {
      constructor(private readonly x: number) {}
      get clientX() {
        return this.x;
      }
      get clientY() {
        return 0;
      }
    }
    detector.start(new PointLike(0) as unknown as { clientX: number; clientY: number });
    detector.move(new PointLike(20) as unknown as { clientX: number; clientY: number });
    vi.advanceTimersByTime(500);
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("cancels when the pointer moves more than 8 px and on end", () => {
    vi.useFakeTimers();
    const onLongPress = vi.fn();
    const detector = createLongPressDetector(onLongPress);
    detector.start({ clientX: 10, clientY: 10 });
    vi.advanceTimersByTime(200);
    detector.move({ clientX: 18, clientY: 10 });
    vi.advanceTimersByTime(400);
    expect(onLongPress).not.toHaveBeenCalled();

    detector.start({ clientX: 10, clientY: 10 });
    detector.move({ clientX: 18, clientY: 17 });
    vi.advanceTimersByTime(500);
    expect(onLongPress).not.toHaveBeenCalled();

    detector.start({ clientX: 10, clientY: 10 });
    vi.advanceTimersByTime(200);
    detector.end();
    vi.advanceTimersByTime(500);
    expect(onLongPress).not.toHaveBeenCalled();
  });
});
