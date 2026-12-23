import { readFileSync } from "fs";
import { resolve } from "path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LAYOUT_IDS, getLayout } from "../registry";

vi.mock("expo-asset", () => ({
  Asset: {
    fromModule: (mod: unknown) => ({
      localUri: String(mod),
      uri: String(mod),
      downloadAsync: vi.fn(async () => undefined),
    }),
  },
}));

vi.mock("expo-file-system", () => ({
  File: class {
    constructor(private readonly uri: string) {}
    async arrayBuffer(): Promise<ArrayBuffer> {
      const buf = readFileSync(this.uri);
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
  },
}));

vi.mock("./static/data.rn", async () => {
  const { LAYOUTS } = await import("../registry/layouts");
  const textPacks: Record<string, unknown> = {};
  const layouts: Record<string, () => unknown> = {};
  for (const layout of Object.values(LAYOUTS)) {
    const packId = layout.text.id;
    const dir = resolve("src/data/packs/text", packId);
    textPacks[packId] = {
      pageCount: layout.pageCount,
      archive: () => resolve(dir, "pack.zip"),
      bismillah: () =>
        JSON.parse(readFileSync(resolve(dir, "bismillah.json"), "utf8")),
    };
    layouts[layout.id] = () => textPacks[packId];
  }
  return { staticData: { textPacks, fontPacks: {}, layouts } };
});

import {
  clearPageCache,
  getBismillahFromJson,
  getPackIndexFromJson,
  getPageFromJson,
} from "./data-loader.rn";

afterEach(() => clearPageCache());

describe("RN compressed archive data loader", () => {
  it.each(LAYOUT_IDS)(
    "extracts index, bismillah, and boundary pages from pack.zip for %s",
    async (layoutId) => {
      const descriptor = getLayout(layoutId)!;

      const bismillah = getBismillahFromJson(layoutId);
      expect(bismillah).toHaveLength(4);

      const index = await getPackIndexFromJson(layoutId);
      expect(index?.pageCount).toBe(604);
      expect(index?.ayahCount).toBe(descriptor.ayahCount);

      const page1 = await getPageFromJson(layoutId, 1);
      expect(page1?.pageNumber).toBe(1);
      expect(page1?.lines.length).toBeGreaterThan(0);

      const page604 = await getPageFromJson(layoutId, 604);
      expect(page604?.pageNumber).toBe(604);
      expect(page604?.lines.length).toBeGreaterThan(0);

      expect(await getPageFromJson(layoutId, 0)).toBeNull();
      expect(await getPageFromJson(layoutId, 605)).toBeNull();
    },
  );
});
