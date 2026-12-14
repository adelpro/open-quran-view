import { describe, expect, it, vi } from "vitest";
import {
  getPackIndexFromJson,
  getPageFromJson,
} from "../../../core/data-loader.rn";
import {
  getAyahWordPosition,
  getWordIdForAyahPosition,
} from "../../../core/lookup.rn";

vi.mock("../../../core/data-loader.rn", () => ({
  getPackIndexFromJson: vi.fn(),
  getPageFromJson: vi.fn(),
}));

const word = (id: number, position: number, charType = "word") => ({
  id,
  position,
  charType,
  surah: 2,
  verse: 62,
  text: "x",
  pageNumber: 10,
});

describe("getAyahWordPosition", () => {
  it("counts across lines, where the pack restarts position", async () => {
    vi.mocked(getPackIndexFromJson).mockReturnValue({
      versePages: { "2:62": 10 },
    } as never);
    vi.mocked(getPageFromJson).mockResolvedValue({
      pageNumber: 10,
      lines: [
        { lineNumber: 1, metadata: { verseKey: "2:62" }, words: [word(1, 1), word(2, 2), word(3, 3)] },
        { lineNumber: 2, metadata: { verseKey: "2:62" }, words: [word(4, 1), word(5, 2), word(6, 3)] },
      ],
    } as never);

    await expect(getAyahWordPosition(2, 62, 5, "hafs-tanzil-unicode")).resolves.toBe(5);
  });

  it("ignores ayah markers", async () => {
    vi.mocked(getPackIndexFromJson).mockReturnValue({
      versePages: { "2:62": 10 },
    } as never);
    vi.mocked(getPageFromJson).mockResolvedValue({
      pageNumber: 10,
      lines: [
        { lineNumber: 1, metadata: { verseKey: "2:62" }, words: [word(1, 1), word(2, 0, "end"), word(3, 2)] },
      ],
    } as never);

    await expect(getAyahWordPosition(2, 62, 3, "hafs-tanzil-unicode")).resolves.toBe(2);
  });

  it("returns null when the word is not on the verse's page", async () => {
    vi.mocked(getPackIndexFromJson).mockReturnValue({
      versePages: { "2:62": 10 },
    } as never);
    vi.mocked(getPageFromJson).mockResolvedValue({
      pageNumber: 10,
      lines: [
        { lineNumber: 1, metadata: { verseKey: "2:62" }, words: [word(1, 1)] },
      ],
    } as never);

    await expect(getAyahWordPosition(2, 62, 999, "hafs-tanzil-unicode")).resolves.toBeNull();
  });
});

describe("getWordIdForAyahPosition", () => {
  it("resolves word id across lines from a 1-based ayah word position", async () => {
    vi.mocked(getPackIndexFromJson).mockReturnValue({
      versePages: { "2:62": 10 },
    } as never);
    vi.mocked(getPageFromJson).mockImplementation(async (_layout, pageNumber) =>
      pageNumber === 10
        ? ({
            pageNumber: 10,
            lines: [
              { lineNumber: 1, metadata: { verseKey: "2:62" }, words: [word(1, 1), word(2, 2), word(3, 3)] },
              { lineNumber: 2, metadata: { verseKey: "2:62" }, words: [word(4, 1), word(5, 2), word(6, 3)] },
            ],
          } as never)
        : null,
    );

    await expect(getWordIdForAyahPosition(2, 62, 5, "hafs-tanzil-unicode")).resolves.toBe(5);
    await expect(getWordIdForAyahPosition(2, 62, 0, "hafs-tanzil-unicode")).resolves.toBeNull();
    await expect(getWordIdForAyahPosition(2, 62, 99, "hafs-tanzil-unicode")).resolves.toBeNull();
  });
});
