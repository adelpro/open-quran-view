/**
 * Zero-dependency ZIP archive reader and RFC 1951 raw DEFLATE decompressor.
 *
 * Used by both web and React Native loaders to extract individual `pages/NNN.json`,
 * `index.json`, and `bismillah.json` entries on demand from a pack's `pack.zip`
 * without inflating the whole mushaf at once.
 */

const EOCD_SIG = 0x06_05_4b_50;
const CD_SIG = 0x02_01_4b_50;
const LFH_SIG = 0x04_03_4b_50;

// RFC 1951 static tables.
const LENGTH_BASE = new Uint16Array([
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67,
  83, 99, 115, 131, 163, 195, 227, 258,
]);
const LENGTH_EXTRA = new Uint8Array([
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5,
  5, 5, 0,
]);
const DIST_BASE = new Uint16Array([
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513,
  769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
]);
const DIST_EXTRA = new Uint8Array([
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11,
  11, 12, 12, 13, 13,
]);
const CL_ORDER = new Uint8Array([
  16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15,
]);

type HuffmanTable = {
  /** Lookup indexed by reversed bit code (width = `bits`). Entry = `(sym << 4) | len`. */
  table: Int32Array;
  bits: number;
  mask: number;
};

function reverseBits(code: number, length: number): number {
  let out = 0;
  for (let i = 0; i < length; i++) {
    out = (out << 1) | (code & 1);
    code >>>= 1;
  }
  return out;
}

function buildHuffman(lengths: Uint8Array, count: number): HuffmanTable {
  let maxBits = 0;
  const blCount = new Uint16Array(16);
  for (let i = 0; i < count; i++) {
    const len = lengths[i];
    if (len > 0) {
      blCount[len]++;
      if (len > maxBits) maxBits = len;
    }
  }
  if (maxBits === 0) {
    return { table: new Int32Array(1), bits: 1, mask: 0 };
  }

  const nextCode = new Uint16Array(16);
  let code = 0;
  for (let bits = 1; bits <= maxBits; bits++) {
    code = (code + blCount[bits - 1]) << 1;
    nextCode[bits] = code;
  }

  const size = 1 << maxBits;
  const table = new Int32Array(size).fill(-1);
  for (let sym = 0; sym < count; sym++) {
    const len = lengths[sym];
    if (len === 0) continue;
    const rev = reverseBits(nextCode[len]++, len);
    const step = 1 << len;
    const entry = (sym << 4) | len;
    for (let fill = rev; fill < size; fill += step) {
      table[fill] = entry;
    }
  }

  return { table, bits: maxBits, mask: size - 1 };
}

const FIXED_LIT_LEN = (() => {
  const lengths = new Uint8Array(288);
  lengths.fill(8, 0, 144);
  lengths.fill(9, 144, 256);
  lengths.fill(7, 256, 280);
  lengths.fill(8, 280, 288);
  return buildHuffman(lengths, 288);
})();

const FIXED_DIST = (() => {
  const lengths = new Uint8Array(32).fill(5);
  return buildHuffman(lengths, 32);
})();

/** Inflates an RFC 1951 raw DEFLATE byte stream. */
export function inflateRaw(
  input: Uint8Array,
  expectedSize?: number,
): Uint8Array {
  let pos = 0;
  let bitBuf = 0;
  let bitCount = 0;
  const inputLen = input.length;

  let out = new Uint8Array(
    expectedSize && expectedSize > 0
      ? expectedSize
      : Math.max(256, inputLen * 4),
  );
  let outPos = 0;

  const ensureOut = (need: number) => {
    const target = outPos + need;
    if (target <= out.length) return;
    let nextLen = out.length * 2;
    while (nextLen < target) nextLen *= 2;
    const next = new Uint8Array(nextLen);
    next.set(out.subarray(0, outPos));
    out = next;
  };

  const readBits = (n: number): number => {
    while (bitCount < n) {
      if (pos >= inputLen) throw new Error("inflate: unexpected end of input");
      bitBuf |= input[pos++] << bitCount;
      bitCount += 8;
    }
    const val = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return val;
  };

  const decodeSymbol = (huff: HuffmanTable): number => {
    while (bitCount < huff.bits && pos < inputLen) {
      bitBuf |= input[pos++] << bitCount;
      bitCount += 8;
    }
    const entry = huff.table[bitBuf & huff.mask];
    if (entry < 0) throw new Error("inflate: invalid Huffman code");
    const len = entry & 0xf;
    if (len > bitCount) throw new Error("inflate: truncated Huffman code");
    bitBuf >>>= len;
    bitCount -= len;
    return entry >>> 4;
  };

  for (;;) {
    const bfinal = readBits(1);
    const btype = readBits(2);

    if (btype === 0) {
      // Stored (uncompressed) block: discard remaining bits in current byte.
      const drop = bitCount & 7;
      if (drop > 0) {
        bitBuf >>>= drop;
        bitCount -= drop;
      }
      // Rewind any whole buffered bytes back into `pos`.
      const bufferedBytes = bitCount >>> 3;
      pos -= bufferedBytes;
      bitBuf = 0;
      bitCount = 0;

      if (pos + 4 > inputLen) throw new Error("inflate: truncated stored header");
      const len = input[pos] | (input[pos + 1] << 8);
      const nlen = input[pos + 2] | (input[pos + 3] << 8);
      pos += 4;
      if ((len ^ 0xffff) !== nlen) {
        throw new Error("inflate: stored block length mismatch");
      }
      if (pos + len > inputLen) throw new Error("inflate: truncated stored block");
      ensureOut(len);
      out.set(input.subarray(pos, pos + len), outPos);
      pos += len;
      outPos += len;
    } else if (btype === 1 || btype === 2) {
      let litLenTable = FIXED_LIT_LEN;
      let distTable = FIXED_DIST;

      if (btype === 2) {
        const hlit = readBits(5) + 257;
        const hdist = readBits(5) + 1;
        const hclen = readBits(4) + 4;
        const clLengths = new Uint8Array(19);
        for (let i = 0; i < hclen; i++) {
          clLengths[CL_ORDER[i]] = readBits(3);
        }
        const clTable = buildHuffman(clLengths, 19);
        const total = hlit + hdist;
        const lengths = new Uint8Array(total);
        let idx = 0;
        while (idx < total) {
          const sym = decodeSymbol(clTable);
          if (sym < 16) {
            lengths[idx++] = sym;
          } else if (sym === 16) {
            if (idx === 0) throw new Error("inflate: invalid repeat code");
            const repeat = readBits(2) + 3;
            const prev = lengths[idx - 1];
            if (idx + repeat > total) throw new Error("inflate: code lengths overflow");
            lengths.fill(prev, idx, idx + repeat);
            idx += repeat;
          } else if (sym === 17) {
            const repeat = readBits(3) + 3;
            if (idx + repeat > total) throw new Error("inflate: code lengths overflow");
            idx += repeat;
          } else if (sym === 18) {
            const repeat = readBits(7) + 11;
            if (idx + repeat > total) throw new Error("inflate: code lengths overflow");
            idx += repeat;
          } else {
            throw new Error(`inflate: invalid code-length symbol ${sym}`);
          }
        }
        litLenTable = buildHuffman(lengths, hlit);
        distTable = buildHuffman(lengths.subarray(hlit), hdist);
      }

      for (;;) {
        const sym = decodeSymbol(litLenTable);
        if (sym < 256) {
          ensureOut(1);
          out[outPos++] = sym;
        } else if (sym === 256) {
          break;
        } else {
          const lenIdx = sym - 257;
          if (lenIdx >= LENGTH_BASE.length) {
            throw new Error(`inflate: invalid length symbol ${sym}`);
          }
          const copyLen =
            LENGTH_BASE[lenIdx] +
            (LENGTH_EXTRA[lenIdx] > 0 ? readBits(LENGTH_EXTRA[lenIdx]) : 0);
          const distSym = decodeSymbol(distTable);
          if (distSym >= DIST_BASE.length) {
            throw new Error(`inflate: invalid distance symbol ${distSym}`);
          }
          const dist =
            DIST_BASE[distSym] +
            (DIST_EXTRA[distSym] > 0 ? readBits(DIST_EXTRA[distSym]) : 0);
          if (dist > outPos) {
            throw new Error("inflate: back-reference past start of output");
          }
          ensureOut(copyLen);
          let src = outPos - dist;
          for (let i = 0; i < copyLen; i++) {
            out[outPos++] = out[src++];
          }
        }
      }
    } else {
      throw new Error(`inflate: unsupported block type ${btype}`);
    }

    if (bfinal) break;
  }

  return outPos === out.length ? out : out.subarray(0, outPos);
}

type ZipEntryMeta = {
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localOffset: number;
};

const utf8Decoder =
  typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8") : null;

function decodeUtf8(bytes: Uint8Array): string {
  if (utf8Decoder) return utf8Decoder.decode(bytes);
  // Minimal pure-JS UTF-8 fallback for runtimes without TextDecoder.
  const chunks: string[] = [];
  let chunk = "";
  for (let i = 0; i < bytes.length; ) {
    const b0 = bytes[i++];
    let cp: number;
    if (b0 < 0x80) {
      cp = b0;
    } else if ((b0 & 0xe0) === 0xc0) {
      cp = ((b0 & 0x1f) << 6) | (bytes[i++] & 0x3f);
    } else if ((b0 & 0xf0) === 0xe0) {
      cp =
        ((b0 & 0x0f) << 12) |
        ((bytes[i++] & 0x3f) << 6) |
        (bytes[i++] & 0x3f);
    } else {
      cp =
        ((b0 & 0x07) << 18) |
        ((bytes[i++] & 0x3f) << 12) |
        ((bytes[i++] & 0x3f) << 6) |
        (bytes[i++] & 0x3f);
    }
    if (cp <= 0xffff) {
      chunk += String.fromCharCode(cp);
    } else {
      const n = cp - 0x10000;
      chunk += String.fromCharCode(0xd800 | (n >> 10), 0xdc00 | (n & 0x3ff));
    }
    if (chunk.length >= 4096) {
      chunks.push(chunk);
      chunk = "";
    }
  }
  if (chunk) chunks.push(chunk);
  return chunks.join("");
}

/** True when `bytes` begins with a ZIP local-file-header signature (`PK\x03\x04`). */
export function isZipBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

export type ZipArchive = {
  has(name: string): boolean;
  names(): string[];
  readBytes(name: string): Uint8Array | null;
  readText(name: string): string | null;
  readJson<T>(name: string): T | null;
};

/**
 * Indexes a ZIP archive's central directory for O(1) entry lookup and lazy
 * per-entry decompression.
 */
export function parseZip(source: Uint8Array | ArrayBuffer): ZipArchive {
  const bytes = source instanceof Uint8Array ? source : new Uint8Array(source);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const total = bytes.byteLength;

  const need = (offset: number, length: number, what: string) => {
    if (offset < 0 || offset + length > total) {
      throw new Error(`zip: ${what} runs past end of archive`);
    }
  };

  let eocd = -1;
  const minEocd = Math.max(0, total - 65_557);
  for (let at = total - 22; at >= minEocd; at--) {
    if (view.getUint32(at, true) === EOCD_SIG) {
      eocd = at;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip: missing end-of-central-directory record");

  const entryCount = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const entries = new Map<string, ZipEntryMeta>();

  for (let i = 0; i < entryCount; i++) {
    need(cursor, 46, `central directory entry ${i}`);
    if (view.getUint32(cursor, true) !== CD_SIG) {
      throw new Error(`zip: bad central directory entry ${i}`);
    }
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    need(cursor + 46, nameLen, `central directory name ${i}`);
    const name = decodeUtf8(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    entries.set(name, {
      method,
      compressedSize,
      uncompressedSize,
      localOffset,
    });
    cursor += 46 + nameLen + extraLen + commentLen;
  }

  const readBytes = (name: string): Uint8Array | null => {
    const meta = entries.get(name);
    if (!meta) return null;
    need(meta.localOffset, 30, `local header for ${name}`);
    if (view.getUint32(meta.localOffset, true) !== LFH_SIG) {
      throw new Error(`zip: bad local header for ${name}`);
    }
    const localNameLen = view.getUint16(meta.localOffset + 26, true);
    const localExtraLen = view.getUint16(meta.localOffset + 28, true);
    const start = meta.localOffset + 30 + localNameLen + localExtraLen;
    need(start, meta.compressedSize, `payload for ${name}`);
    const payload = bytes.subarray(start, start + meta.compressedSize);
    if (meta.method === 0) return payload.slice();
    if (meta.method === 8) return inflateRaw(payload, meta.uncompressedSize);
    throw new Error(`zip: unsupported compression method ${meta.method} for ${name}`);
  };

  const readText = (name: string): string | null => {
    const raw = readBytes(name);
    return raw ? decodeUtf8(raw) : null;
  };

  return {
    has: (name) => entries.has(name),
    names: () => [...entries.keys()],
    readBytes,
    readText,
    readJson: <T>(name: string): T | null => {
      const text = readText(name);
      return text === null ? null : (JSON.parse(text) as T);
    },
  };
}
