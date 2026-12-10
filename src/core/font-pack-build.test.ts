// @vitest-environment node

import { expect, it, vi } from "vitest";

vi.mock("../../scripts/read-font-pack-manifests", () => ({
  FONT_PACKS_DIR: "not-a-font-pack-fixture",
}));

vi.mock("../../scripts/read-text-pack-pages", () => ({
  assertTextPackPageFiles: vi.fn(),
  readTextPackPages: () => [],
  readTextPackManifest: () => ({
    totals: { pages: 603, lines: 9028, textLines: 8820, words: 77429, ayahs: 6236 },
  }),
}));

it("rejects a text manifest claiming 603 pages for a 604-page pack", async () => {
  await expect(import("../../scripts/build-font-packs")).rejects.toThrow(
    "hafs-tanzil-604: expected pages=604, found 603",
  );
});
