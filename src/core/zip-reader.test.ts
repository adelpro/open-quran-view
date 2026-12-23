import { deflateRawSync } from "zlib";
import { describe, expect, it } from "vitest";
import { buildZipBuffer } from "../../scripts/build-pack-archives";
import { inflateRaw, isZipBytes, parseZip } from "./zip-reader";

describe("inflateRaw", () => {
  it("inflates empty, short, and long Arabic UTF-8 payloads", () => {
    const samples = [
      "",
      "a",
      "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
      JSON.stringify(
        Array.from({ length: 400 }, (_, i) => ({
          id: i + 1,
          text: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ",
          surah: 1,
          verse: (i % 7) + 1,
        })),
      ),
    ];

    for (const sample of samples) {
      const raw = Buffer.from(sample, "utf8");
      for (const level of [0, 1, 6, 9]) {
        const compressed = deflateRawSync(raw, { level });
        const inflated = inflateRaw(compressed);
        expect(Buffer.from(inflated).toString("utf8")).toBe(sample);
      }
    }
  });

  it("handles overlapping LZ77 back-references", () => {
    const raw = Buffer.from("ABC".repeat(5000) + "X".repeat(2000), "utf8");
    const compressed = deflateRawSync(raw, { level: 9 });
    expect(Buffer.from(inflateRaw(compressed, raw.length))).toEqual(raw);
  });

  it("handles incompressible pseudo-random bytes", () => {
    const raw = new Uint8Array(4096);
    let state = 0x12345678;
    for (let i = 0; i < raw.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      raw[i] = state >>> 24;
    }
    const compressed = deflateRawSync(Buffer.from(raw), { level: 9 });
    expect(inflateRaw(compressed, raw.length)).toEqual(raw);
  });
});

describe("parseZip", () => {
  it("reads stored and deflated entries lazily by name", () => {
    const zip = buildZipBuffer([
      { name: "tiny.json", data: Buffer.from("{}") },
      {
        name: "pages/001.json",
        data: Buffer.from(
          JSON.stringify({
            pageNumber: 1,
            text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ".repeat(30),
          }),
        ),
      },
      { name: "index.json", data: Buffer.from(JSON.stringify({ pageCount: 604 })) },
    ]);

    expect(isZipBytes(zip)).toBe(true);
    expect(isZipBytes(new Uint8Array([0x7b, 0x7d]))).toBe(false);

    const archive = parseZip(zip);
    expect(archive.names()).toEqual(["tiny.json", "pages/001.json", "index.json"]);
    expect(archive.has("pages/001.json")).toBe(true);
    expect(archive.has("pages/999.json")).toBe(false);
    expect(archive.readJson("tiny.json")).toEqual({});
    expect(archive.readJson<{ pageCount: number }>("index.json")).toEqual({
      pageCount: 604,
    });
    expect(
      archive.readJson<{ pageNumber: number; text: string }>("pages/001.json"),
    ).toMatchObject({ pageNumber: 1 });
    expect(archive.readBytes("missing.json")).toBeNull();
  });
});
