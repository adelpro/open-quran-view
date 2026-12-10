// @vitest-environment node

import { createHash } from "crypto";
import { mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { expect, it } from "vitest";

it("keeps the recorded origin tied to the bytes from each acquisition route", async () => {
  const { readFontSource, recordFontSource } = await import("../../scripts/font-provenance");
  const dir = mkdtempSync(join(tmpdir(), "open-quran-view-font-source-"));
  const receipt = join(dir, "p1.ttf.json");
  const converted = Buffer.from("the converted font");
  const downloaded = Buffer.from("the downloaded font");
  const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
  const conversion = "converted from https://example.com/p1.woff2 (wawoff2)";
  const download = "https://example.com/p1.ttf";
  try {
    recordFontSource(receipt, converted, conversion);
    const previous = { source: conversion, sha256: sha256(converted) };
    expect(readFontSource(receipt, sha256(converted))).toBe(conversion);

    recordFontSource(receipt, downloaded, download);
    expect(readFontSource(receipt, sha256(downloaded), previous)).toBe(download);
    expect(readFontSource(receipt, sha256(converted), previous)).toBe(conversion);
    expect(() => readFontSource(receipt, sha256(Buffer.from("other")))).toThrow(
      "No matching acquisition record",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
