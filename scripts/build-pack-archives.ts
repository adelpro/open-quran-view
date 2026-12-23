// Builds a deterministic per-page DEFLATE ZIP archive (`pack.zip`) for every
// text pack under `src/data/packs/text/<packId>/`.
//
// Each entry (`index.json`, `bismillah.json`, `pages/001.json`..`604.json`) is
// compressed independently so web and React Native loaders can extract a single
// page (~2 KB compressed) on demand without inflating the whole mushaf.
//
// Usage:
//   tsx scripts/build-pack-archives.ts            # build pack.zip for all packs
//   tsx scripts/build-pack-archives.ts --check    # verify committed pack.zip files
//   tsx scripts/build-pack-archives.ts qalun-v30-604

import { deflateRawSync } from "zlib";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const TEXT_PACKS_DIR = join(ROOT, "src/data/packs/text");

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb8_8320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffff_ffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffff_ffff) >>> 0;
}

export type ZipInputEntry = {
  name: string;
  data: Buffer;
};

/** Writes a standard deterministic ZIP archive using raw DEFLATE (method 8). */
export function buildZipBuffer(entries: ZipInputEntry[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const checksum = crc32(data);
    const deflated = deflateRawSync(data, { level: 9 });
    // Keep STORE if DEFLATE doesn't shrink tiny files.
    const useDeflate = deflated.length < data.length;
    const payload = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04_03_4b_50, 0); // local file header sig
    localHeader.writeUInt16LE(20, 4); // version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10); // mod time (deterministic)
    localHeader.writeUInt16LE(0x0021, 12); // mod date (1980-01-01)
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra len

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02_01_4b_50, 0); // central dir sig
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x0021, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra len
    centralHeader.writeUInt16LE(0, 32); // comment len
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative local offset

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06_05_4b_50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function collectPackEntries(packDir: string): ZipInputEntry[] {
  const entries: ZipInputEntry[] = [];
  const indexPath = join(packDir, "index.json");
  if (!existsSync(indexPath)) {
    throw new Error(`Missing index.json in ${packDir}`);
  }
  entries.push({ name: "index.json", data: readFileSync(indexPath) });

  const bismillahPath = join(packDir, "bismillah.json");
  if (existsSync(bismillahPath)) {
    entries.push({ name: "bismillah.json", data: readFileSync(bismillahPath) });
  }

  const pagesDir = join(packDir, "pages");
  const pages = readdirSync(pagesDir)
    .filter((file) => /^\d{3}\.json$/.test(file))
    .sort();
  for (const file of pages) {
    entries.push({
      name: `pages/${file}`,
      data: readFileSync(join(pagesDir, file)),
    });
  }
  return entries;
}

export function buildPackArchive(packId: string, checkOnly = false): number {
  const packDir = join(TEXT_PACKS_DIR, packId);
  const outPath = join(packDir, "pack.zip");
  const entries = collectPackEntries(packDir);
  const archive = buildZipBuffer(entries);

  if (checkOnly) {
    if (!existsSync(outPath)) {
      throw new Error(`${packId}: missing pack.zip`);
    }
    const existing = readFileSync(outPath);
    if (!existing.equals(archive)) {
      throw new Error(`${packId}: pack.zip is stale; run tsx scripts/build-pack-archives.ts`);
    }
    return existing.length;
  }

  writeFileSync(outPath, archive);
  const rawBytes = entries.reduce((sum, entry) => sum + entry.data.length, 0);
  console.log(
    `${packId}: pack.zip ${(archive.length / 1048576).toFixed(2)} MB ` +
      `(from ${(rawBytes / 1048576).toFixed(2)} MB, ${entries.length} entries)`,
  );
  return archive.length;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()
) {
  const args = process.argv.slice(2);
  const checkOnly = args.includes("--check");
  const only = args.filter((arg) => !arg.startsWith("--"));
  const packIds = readdirSync(TEXT_PACKS_DIR)
    .filter((name) => statSync(join(TEXT_PACKS_DIR, name)).isDirectory())
    .sort();

  let totalBytes = 0;
  for (const packId of only.length ? only : packIds) {
    totalBytes += buildPackArchive(packId, checkOnly);
  }
  console.log(
    `${checkOnly ? "Verified" : "Built"} archives: ${(totalBytes / 1048576).toFixed(2)} MB total`,
  );
}
