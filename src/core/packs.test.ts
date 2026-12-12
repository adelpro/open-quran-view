import { afterEach, expect, it } from "vitest";
import { getPageChunkUrl, setDataBaseUrl } from "./packs";

afterEach(() => setDataBaseUrl(null));

it("names the missing base URL for an external layout", () => {
  expect(() => getPageChunkUrl("qalun-madani-unicode", 1)).toThrow(
    /setDataBaseUrl/,
  );
});

it("composes a CDN URL for an external layout", () => {
  setDataBaseUrl("https://cdn.example.test/riwayat");
  expect(getPageChunkUrl("qalun-madani-unicode", 1)).toBe(
    "https://cdn.example.test/riwayat/qalun-v30-604/pages/001.json",
  );
});
