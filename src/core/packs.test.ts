import { afterEach, expect, it } from "vitest";
import { getDataBaseUrl, getPageChunkUrl, getTextPackPageCount, setDataBaseUrl } from "./packs";

afterEach(() => setDataBaseUrl(null));

it("resolves bundled URLs for all riwayat without setDataBaseUrl", () => {
  expect(getPageChunkUrl("qalun-madani-unicode", 1)).toMatch(
    /qalun-v30-604\/pages\/001\.json$/,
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

it("reads the pack page count for every riwaya", () => {
  expect(getTextPackPageCount("qalun-madani-unicode")).toBe(604);
});

it("composes a CDN URL when setDataBaseUrl is configured", () => {
  setDataBaseUrl("https://cdn.example.test/riwayat");
  expect(getPageChunkUrl("qalun-madani-unicode", 1)).toBe(
    "https://cdn.example.test/riwayat/qalun-v30-604/pages/001.json",
  );
});
