import { describe, expect, it } from "vitest";
import { RIWAYA_EDITIONS, RIWAYA_EDITION_IDS } from "./riwaya-editions";

describe("riwaya editions", () => {
  it("pins five editions in build order", () => {
    expect(RIWAYA_EDITION_IDS).toEqual(["qalun", "duri", "susi", "shubah", "bazzi"]);
  });

  it("pins every hash and the shared grid", () => {
    for (const edition of Object.values(RIWAYA_EDITIONS)) {
      expect(edition.sha256, edition.id).toMatch(/^[0-9a-f]{64}$/);
      expect(edition.docx.sha256, edition.id).toMatch(/^[0-9a-f]{64}$/);
      expect(edition.font.sha256, edition.id).toMatch(/^[0-9a-f]{64}$/);
      expect(edition.expected.pages, edition.id).toBe(604);
      expect(edition.expected.lines, edition.id).toBe(9046);
      expect(edition.expected.headers, edition.id).toBe(114);
      expect(edition.expected.bismillah, edition.id).toBeGreaterThanOrEqual(112);
    }
  });

  it("keeps ids and packs unique", () => {
    const layouts = Object.values(RIWAYA_EDITIONS).map(({ layoutId }) => layoutId);
    const packs = Object.values(RIWAYA_EDITIONS).map(({ packId }) => packId);
    expect(new Set(layouts).size).toBe(layouts.length);
    expect(new Set(packs).size).toBe(packs.length);
  });
});
