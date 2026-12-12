/**
 * Builds one King Fahd riwaya pack from its published archive.
 *
 *   tsx scripts/build-riwaya-pack.ts --edition=qalun [--check]
 *   tsx scripts/build-riwaya-pack.ts --all [--check]
 *
 * Unlike the Warsh builder, there is no anchor to project onto: the DOCX is the
 * only source, and it records the printed lines itself. Every input is pinned
 * by SHA-256, every count is asserted against `scripts/riwaya-editions.ts`, and
 * the face must draw every codepoint the edition prints.
 */
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { execFileSync } from "child_process";
import { fileURLToPath, pathToFileURL } from "url";
import { parseKfgqpcDocx } from "./kfgqpc-docx";
import { toPrintPages, type PrintPagesTotals } from "./kfgqpc-print-pages";
import { unzipEntry } from "./zip-entry";
import { cmapCodepoints } from "./font-coverage";
import {
  RIWAYA_EDITION_IDS,
  RIWAYA_EDITIONS,
  type RiwayaEdition,
  type RiwayaEditionId,
} from "./riwaya-editions";

const ROOT = join(import.meta.dirname, "..");
const SCRATCH = join(process.env.TEMP ?? "", "opencode/riwaya");

const sha256 = (buffer: Buffer | string): string =>
  createHash("sha256").update(buffer).digest("hex");

const hex = (codepoint: number): string =>
  `U+${codepoint.toString(16).toUpperCase().padStart(4, "0")}`;

/** Throws when the parsed edition does not match its pinned identity. */
export function assertEdition(
  edition: RiwayaEdition,
  totals: PrintPagesTotals,
  codepoints: ReadonlySet<number>,
  coverage: ReadonlySet<number>,
): void {
  const mismatches: string[] = [];
  for (const key of [
    "pages",
    "lines",
    "textLines",
    "headers",
    "bismillah",
    "words",
    "ayahs",
  ] as const) {
    if (totals[key] !== edition.expected[key]) {
      mismatches.push(`${key} ${totals[key]} (expected ${edition.expected[key]})`);
    }
  }
  if (codepoints.size !== edition.expected.codepoints) {
    mismatches.push(
      `codepoints ${codepoints.size} (expected ${edition.expected.codepoints})`,
    );
  }
  const missing = [...codepoints].filter((cp) => !coverage.has(cp)).sort((a, b) => a - b);
  if (missing.length) {
    throw new Error(
      `${edition.id}: ${edition.font.family} is missing ${missing.map(hex).join(", ")}`,
    );
  }
  if (mismatches.length) {
    throw new Error(
      `${edition.id}: ${mismatches.join("; ")}. Update scripts/riwaya-editions.ts together with the data.`,
    );
  }
}

function readArchive(edition: RiwayaEdition): Buffer {
  const name = edition.url.split("/").pop()!;
  const path = join(SCRATCH, name);
  if (!existsSync(path)) {
    mkdirSync(SCRATCH, { recursive: true });
    // Download to a file: the archive is larger than execFileSync's 1 MB
    // stdout buffer.
    execFileSync("curl", ["-fsSL", "-o", path, edition.url], { stdio: "inherit" });
  }
  const archive = readFileSync(path);
  if (archive.length !== edition.bytes) {
    throw new Error(`${name}: expected ${edition.bytes} bytes, got ${archive.length}`);
  }
  if (sha256(archive) !== edition.sha256) {
    throw new Error(`${name}: expected ${edition.sha256}, got ${sha256(archive)}`);
  }
  return archive;
}

function pinnedEntry(
  buffer: Buffer,
  entry: { path: string; sha256: string; bytes: number },
): Buffer {
  if (buffer.length !== entry.bytes) {
    throw new Error(`${entry.path}: expected ${entry.bytes} bytes, got ${buffer.length}`);
  }
  if (sha256(buffer) !== entry.sha256) {
    throw new Error(`${entry.path}: expected ${entry.sha256}, got ${sha256(buffer)}`);
  }
  return buffer;
}

/** Every codepoint the printed pages write, headers and markers included. */
function printedCodepoints(xml: string): Set<number> {
  const text = xml.replace(/<[^>]+>/g, "");
  const codepoints = new Set<number>();
  for (const character of text) {
    const cp = character.codePointAt(0)!;
    if (cp > 0x02ff) codepoints.add(cp);
  }
  return codepoints;
}

type Summary = {
  pack: string;
  pages: number;
  ayahs: number;
  words: number;
  codepoints: number;
};

function buildEdition(edition: RiwayaEdition, check: boolean): Summary {
  const archive = readArchive(edition);
  const docx = pinnedEntry(unzipEntry(archive, edition.docx.path), edition.docx);
  const font = pinnedEntry(unzipEntry(archive, edition.font.path), edition.font);
  const xml = unzipEntry(docx, "word/document.xml").toString("utf8");

  const parsed = parseKfgqpcDocx(xml, { markers: edition.markers });
  const { pages, totals } = toPrintPages(parsed);
  const codepoints = printedCodepoints(xml);
  assertEdition(edition, totals, codepoints, cmapCodepoints(font));

  const basmalaLine = parsed.pages
    .flatMap((page) => page.lines)
    .find((line) => line.kind === "bismillah" && line.text);
  if (!basmalaLine?.text) throw new Error(`${edition.id}: no printed basmala`);
  const basmala = basmalaLine.text
    .trim()
    .replace(/[\u06D6-\u06ED]+\$/u, "")
    .trim()
    .split(/\s+/u);
  if (basmala.length !== 4) {
    throw new Error(`${edition.id}: basmala has ${basmala.length} words`);
  }

  const summary: Summary = {
    pack: edition.packId,
    pages: totals.pages,
    ayahs: totals.ayahs,
    words: totals.words,
    codepoints: codepoints.size,
  };
  if (check) return summary;

  const out = join(ROOT, "src/data/packs/text", edition.packId);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "pages.json"), JSON.stringify(pages));
  writeFileSync(
    join(out, "bismillah.json"),
    JSON.stringify(
      {
        source: "printed-basmala",
        words: basmala.map((text, index) => ({
          id: -(index + 1),
          position: index + 1,
          text,
          pageNumber: 1,
          charType: "word" as const,
          surah: 1,
          verse: 1,
        })),
      },
      null,
      2,
    ),
  );

  execFileSync("npx", ["tsx", "scripts/build-page-chunks.ts", edition.packId], {
    cwd: ROOT,
    stdio: "inherit",
    shell: true,
  });

  const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")) as {
    index: { sha256: string };
    pages: { path: string; sha256: string }[];
  };
  writeFileSync(
    join(out, "provenance.json"),
    JSON.stringify(
      {
        pack: edition.packId,
        version: "1.0.0",
        generatedBy: "scripts/build-riwaya-pack.ts",
        generatedAt: new Date().toISOString(),
        inputs: [
          {
            id: "text",
            layer: "text",
            url: edition.url,
            version: `${edition.url.split("/").pop()}, member ${edition.docx.path}`,
            sha256: edition.sha256,
            bytes: archive.length,
            docxSha256: sha256(docx),
            fontSha256: sha256(font),
            words: totals.words,
            ayahs: totals.ayahs,
            codepoints: codepoints.size,
            license: edition.license,
          },
        ],
        outputs: {
          "index.json": manifest.index.sha256,
          ...Object.fromEntries(
            manifest.pages.map(({ path, sha256: digest }) => [path, digest]),
          ),
        },
      },
      null,
      2,
    ) + "\n",
  );

  return summary;
}

function main(args: string[]): void {
  const check = args.includes("--check");
  const all = args.includes("--all");
  const requested = args.find((arg) => arg.startsWith("--edition="))?.split("=")[1];

  if (!all && !requested) {
    throw new Error(`Pass --edition=<id> or --all. Known editions: ${RIWAYA_EDITION_IDS.join(", ")}`);
  }
  const ids = all ? RIWAYA_EDITION_IDS : [requested as RiwayaEditionId];
  const summaries = ids.map((id) => {
    const edition = RIWAYA_EDITIONS[id];
    if (!edition) throw new Error(`Unknown edition ${id}`);
    return buildEdition(edition, check);
  });
  console.log(JSON.stringify(summaries, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
