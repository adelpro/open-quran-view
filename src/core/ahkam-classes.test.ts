import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import {
  AHKAM_COLOR_CLASSES,
  HAFS_AHKAM_CLASSES,
  WARSH_AHKAM_CLASSES,
  getAhkamClassesForLayout,
  getAhkamRuleColors,
  layoutHasAhkam,
} from "./ahkam-classes";
import { AHKAM_PALETTE } from "./ahkam-palette";
import { LAYOUT_IDS, getLayout } from "../registry";
import { TAJWEED_COLORS, WARSH_AHKAM_GROUPS, rnWordSegments, wordSegments } from "./word-tajweed";
import type { Word } from "./types";

const word = (text: string, tajweed: [number, number, string][]): Word =>
  ({
    id: 1,
    position: 1,
    text,
    pageNumber: 1,
    charType: "word",
    surah: 1,
    verse: 1,
    tajweed,
  }) as Word;

describe("ahkam classes and palette", () => {
  it("maps every Hafs rule to its class colour in TAJWEED_COLORS and hafs lookup", () => {
    const hafsColors = getAhkamRuleColors("hafs")!;
    for (const entry of HAFS_AHKAM_CLASSES) {
      expect(entry.riwaya).toBe("hafs");
      expect(entry.ar.length).toBeGreaterThan(0);
      expect(entry.en.length).toBeGreaterThan(0);
      for (const rule of entry.rules) {
        expect(hafsColors[rule]).toBe(entry.color);
        expect(TAJWEED_COLORS[rule]).toBe(entry.color);
      }
    }
  });

  it("maps all 10 Warsh madd rules to one palette colour without mutating Hafs", () => {
    const warshColors = getAhkamRuleColors("warsh")!;
    const hafsColors = getAhkamRuleColors("hafs")!;
    const maddClass = WARSH_AHKAM_CLASSES.find((entry) => entry.id === "madd")!;
    expect(maddClass.color).toBe(AHKAM_PALETTE.madd);
    expect(maddClass.rules).toHaveLength(10);
    for (const rule of maddClass.rules) {
      expect(warshColors[rule]).toBe(AHKAM_PALETTE.madd);
    }
    expect(hafsColors.madd_muttasil).toBe(AHKAM_PALETTE.hafsMaddSecondary);
    expect(hafsColors.madd_munfasil).toBe(AHKAM_PALETTE.hafsMaddSecondary);

    const precedence = getLayout("warsh-azraq-qud-unicode")!.ahkamPrecedence!;
    const sample = word("مَا", [[0, 2, "madd_muttasil"]]);
    expect(wordSegments(sample, precedence)[0].color).toBe(AHKAM_PALETTE.madd);
    expect(rnWordSegments(sample, precedence)[0].color).toBe(AHKAM_PALETTE.madd);
    expect(wordSegments(sample)[0].color).toBe(AHKAM_PALETTE.hafsMaddSecondary);
  });

  it("keeps WARSH_AHKAM_GROUPS synced and excludes ishmam", () => {
    expect(Object.keys(WARSH_AHKAM_GROUPS)).toEqual(
      WARSH_AHKAM_CLASSES.map((entry) => entry.id),
    );
    for (const entry of [...HAFS_AHKAM_CLASSES, ...WARSH_AHKAM_CLASSES]) {
      expect(entry.rules).not.toContain("ishmam");
    }
  });

  it("reports ahkam support strictly by layout id", () => {
    for (const id of LAYOUT_IDS) {
      const expected = id === "hafs-tanzil-unicode" || id === "warsh-azraq-qud-unicode";
      expect(layoutHasAhkam(id), id).toBe(expected);
      if (expected) {
        expect(getAhkamClassesForLayout(id).length, id).toBeGreaterThan(0);
      } else {
        expect(getAhkamClassesForLayout(id), id).toEqual([]);
      }
    }
    expect(layoutHasAhkam("unknown-layout")).toBe(false);
    expect(getAhkamClassesForLayout("unknown-layout")).toEqual([]);
  });

  it("matches bundled src/data/metadata/ahkam.json exactly", () => {
    const jsonPath = join(process.cwd(), "src/data/metadata/ahkam.json");
    const json = JSON.parse(readFileSync(jsonPath, "utf8"));
    expect(json).toEqual(AHKAM_COLOR_CLASSES);
  });
});
