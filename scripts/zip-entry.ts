import { inflateRawSync } from "zlib";

/**
 * Reads one member out of a ZIP archive through its central directory.
 *
 * The build scripts need exactly one file from each upstream archive, and the
 * project takes no new dependencies, so this stays one function instead of a
 * library. The central directory is read rather than the local headers because
 * only it always carries the compressed size (local headers may defer it to a
 * data descriptor).
 *
 * Sizes are checked against the buffer before every read, so a truncated or
 * hostile archive throws instead of slicing past the end.
 */
export function unzipEntry(archive: Buffer, name: string): Buffer {
  const need = (offset: number, length: number, what: string): void => {
    if (offset < 0 || offset + length > archive.length) {
      throw new Error(`zip: ${what} runs past the end of the archive (${name})`);
    }
  };

  let eocd = -1;
  for (let at = archive.length - 22; at >= 0; at--) {
    need(at, 4, "end record");
    if (archive.readUInt32LE(at) === 0x06_05_4b_50) {
      eocd = at;
      break;
    }
  }
  if (eocd < 0) throw new Error(`zip: no end of central directory (${name})`);

  const entries = archive.readUInt16LE(eocd + 10);
  let cursor = archive.readUInt32LE(eocd + 16);

  for (let index = 0; index < entries; index++) {
    need(cursor, 46, `central directory entry ${index}`);
    if (archive.readUInt32LE(cursor) !== 0x02_01_4b_50) {
      throw new Error(`zip: bad central directory entry ${index} (${name})`);
    }
    const method = archive.readUInt16LE(cursor + 10);
    const compressedSize = archive.readUInt32LE(cursor + 20);
    const nameLength = archive.readUInt16LE(cursor + 28);
    const extraLength = archive.readUInt16LE(cursor + 30);
    const commentLength = archive.readUInt16LE(cursor + 32);
    const localOffset = archive.readUInt32LE(cursor + 42);
    need(cursor + 46, nameLength, `central directory name ${index}`);
    const entryName = archive.toString("utf8", cursor + 46, cursor + 46 + nameLength);

    if (entryName === name) {
      need(localOffset, 30, `local header for ${name}`);
      if (archive.readUInt32LE(localOffset) !== 0x04_03_4b_50) {
        throw new Error(`zip: bad local header for ${name}`);
      }
      const start =
        localOffset + 30 + archive.readUInt16LE(localOffset + 26) + archive.readUInt16LE(localOffset + 28);
      need(start, compressedSize, `compressed data for ${name}`);
      const data = archive.subarray(start, start + compressedSize);
      if (method === 0) return Buffer.from(data);
      if (method === 8) return inflateRawSync(data);
      throw new Error(`zip: unsupported compression ${method} for ${name}`);
    }

    cursor += 46 + nameLength + extraLength + commentLength;
  }

  throw new Error(`zip: member not found: ${name}`);
}
