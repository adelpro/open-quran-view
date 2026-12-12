import { expect, it } from "vitest";
import { assertEdition } from "./build-riwaya-pack";
import { RIWAYA_EDITIONS } from "./riwaya-editions";

const totals = {
  pages: 604,
  lines: 9046,
  textLines: 8819,
  headers: 114,
  bismillah: 113,
  words: 77_427,
  ayahs: 6_214,
};

it("rejects a font that cannot draw one printed codepoint", () => {
  const edition = { ...RIWAYA_EDITIONS.qalun, expected: { ...totals, codepoints: 2 } };
  expect(() =>
    assertEdition(edition, totals, new Set([0x0643, 0x0870]), new Set([0x0643])),
  ).toThrow(/U\+0870/);
});

it("rejects a count that drifted", () => {
  const edition = { ...RIWAYA_EDITIONS.qalun, expected: { ...totals, codepoints: 1 } };
  expect(() =>
    assertEdition(edition, { ...totals, words: 1 }, new Set([0x0643]), new Set([0x0643])),
  ).toThrow(/words/);
});
