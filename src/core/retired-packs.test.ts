import { existsSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { LAYOUT_IDS, getLayout } from "../registry";

const root = process.cwd();
const packs = (...parts: string[]) => join(root, "src/data/packs", ...parts);

/**
 * Packs that the King Fahd chain replaced. Their ids are breaking-change
 * material: nothing may keep shipping them beside the four locked layouts.
 */
const RETIRED = {
  text: [
    "hafs-madani-604",
    "hafs-madani-604-unicode",
    "hafs-uthmani-604",
  ],
  fonts: ["hafs-qcf-v2-pages", "hafs-qcf-v4-pages", "hafs-unicode-text"],
};

describe("retired packs", () => {
  it("leaves no Quran Foundation or renamed pack directory on disk", () => {
    for (const pack of RETIRED.text) {
      expect(existsSync(packs("text", pack)), pack).toBe(false);
    }
    for (const pack of RETIRED.fonts) {
      expect(existsSync(packs("fonts", pack)), pack).toBe(false);
    }
  });

  it("keeps every directory the four layouts name", () => {
    for (const id of LAYOUT_IDS) {
      const layout = getLayout(id)!;
      expect(existsSync(packs("text", layout.text.id, "manifest.json")), layout.text.id).toBe(true);
      expect(existsSync(packs("fonts", layout.fonts.text.id, "manifest.json")), layout.fonts.text.id).toBe(true);
      if (layout.fonts.ayah) {
        expect(existsSync(packs("fonts", layout.fonts.ayah.id, "manifest.json")), layout.fonts.ayah.id).toBe(true);
      }
    }
  });
});
