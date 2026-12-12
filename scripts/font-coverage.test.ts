import { readFileSync } from "fs";
import { expect, it } from "vitest";
import { cmapCodepoints, missingCodepoints } from "./font-coverage";

const WARSH = "src/data/packs/fonts/warsh-text/KFGQPC-Warsh-V30.ttf";

it("reads the cmap of a committed face", () => {
  const codes = cmapCodepoints(readFileSync(WARSH));
  expect(codes.has(0x0643)).toBe(true);
  expect(codes.size).toBeGreaterThan(500);
});

it("lists the codepoints a face cannot draw", () => {
  const font = readFileSync(WARSH);
  expect(missingCodepoints(font, new Set([0x0643, 0x0870]))).toEqual([]);
  expect(missingCodepoints(font, new Set([0x0643, 0x10FFFF]))).toEqual([0x10ffff]);
});
