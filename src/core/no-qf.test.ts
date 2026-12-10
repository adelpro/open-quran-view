import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { extname, join } from "path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const SOURCE_ROOTS = ["src", "scripts"];
const PACKAGE = "package.json";
const TEXT = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".jsonc", ".md"]);

/** Tokens that only exist because the Quran Foundation API was the source. */
// Built from parts so this gate does not match its own source.
const BANNED = [
  /quran\.foundation/i,
  new RegExp("QF" + "_CLIENT"),
  new RegExp("text" + "_qpc_hafs"),
  new RegExp("@" + "quranjs/api"),
];

function files(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => TEXT.has(extname(file)))
    // Pack data is generated output, not code or documentation.
    .filter((file) => !file.includes(join("data", "packs")));
}

function offenders(roots: string[]): string[] {
  const hits: string[] = [];
  for (const path of roots.flatMap(files)) {
    const content = readFileSync(path, "utf8");
    for (const pattern of BANNED) {
      if (pattern.test(content)) hits.push(`${path}: ${pattern}`);
    }
  }
  return hits;
}

describe("Quran Foundation removal", () => {
  it("keeps no QF endpoint, credential or field name in src and scripts", () => {
    expect(offenders(SOURCE_ROOTS)).toEqual([]);
  });

  it("keeps no QF client dependency", () => {
    expect(offenders([PACKAGE])).toEqual([]);
  });

  it("no longer ships the QF scripts", () => {
    for (const script of ["qf-api.ts", "page-transform.ts", "fetch-pages.ts", "fetch-metadata.ts"]) {
      expect(existsSync(join(root, "scripts", script)), script).toBe(false);
    }
  });
});
