import { afterEach, expect, it } from "vitest";
import { getDataBaseUrl, getPageChunkUrl, getTextPackPageCount, setDataBaseUrl } from "./packs";

afterEach(() => setDataBaseUrl(null));

it("names the missing base URL for an external layout", () => {
  expect(() => getPageChunkUrl("qalun-madani-unicode", 1)).toThrow(
    /setDataBaseUrl/,
  );
});

it("shares the base URL across the core and view bundles", () => {
  setDataBaseUrl("https://cdn.test/packs");
  // Each tsup entry bundles its own copy of this module; the override lives on
  // the global object so every copy reads the same value.
  expect(
    (globalThis as unknown as Record<string, string | null | undefined>)[
      "__openQuranViewDataBaseUrl"
    ],
  ).toBe("https://cdn.test/packs/");
  expect(getDataBaseUrl()).toBe("https://cdn.test/packs/");
});

it("takes an external pack's page count from its descriptor", () => {
  expect(getTextPackPageCount("qalun-madani-unicode")).toBe(604);
});

it("composes a CDN URL for an external layout", () => {
  setDataBaseUrl("https://cdn.example.test/riwayat");
  expect(getPageChunkUrl("qalun-madani-unicode", 1)).toBe(
    "https://cdn.example.test/riwayat/qalun-v30-604/pages/001.json",
  );
});
