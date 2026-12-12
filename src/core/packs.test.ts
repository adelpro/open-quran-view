import { afterEach, expect, it } from "vitest";
import { getPageChunkUrl, getTextPackPageCount, setDataBaseUrl } from "./packs";

afterEach(() => setDataBaseUrl(null));

it("names the missing base URL for an external layout", () => {
  expect(() => getPageChunkUrl("qalun-madani-unicode", 1)).toThrow(
    /setDataBaseUrl/,
  );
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
