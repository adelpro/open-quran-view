import { createHash, randomUUID } from "crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

type Acquisition = { sha256: string; source: string };
const RECEIPTS = fileURLToPath(new URL("../build/font-pack-acquisitions/", import.meta.url));

export function fontReceipt(packId: string, file: string): string {
  return join(RECEIPTS, packId, file + ".json");
}

export function fontSha256(font: Buffer): string {
  return createHash("sha256").update(font).digest("hex");
}

export function recordFontSource(receipt: string, font: Buffer, source: string): void {
  writeAcquisition(receipt, { sha256: fontSha256(font), source });
}

function writeAcquisition(receipt: string, acquisition: Acquisition): void {
  mkdirSync(dirname(receipt), { recursive: true });
  const temporary = `${receipt}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify(acquisition) + "\n", { flag: "wx" });
    renameSync(temporary, receipt);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
}

function readAcquisition(receipt: string): Acquisition | null {
  try {
    const recorded = JSON.parse(readFileSync(receipt, "utf8")) as Partial<Acquisition> | null;
    if (typeof recorded?.sha256 === "string" && typeof recorded.source === "string" && recorded.source) {
      return { sha256: recorded.sha256, source: recorded.source };
    }
  } catch {
    // Let the caller fall back to the previous manifest if it matches the bytes.
  }
  return null;
}

export function readFontSource(
  receipt: string,
  sha256: string,
  previous?: Acquisition,
): string {
  const recorded = existsSync(receipt) ? readAcquisition(receipt) : undefined;
  if (recorded?.sha256 === sha256) return recorded.source;
  if (previous?.sha256 === sha256 && previous.source) {
    if (recorded === null) {
      try {
        writeAcquisition(receipt, previous);
      } catch {
        // A locked receipt must not block regeneration from a verified manifest.
      }
    }
    return previous.source;
  }
  throw new Error(
    `No matching acquisition record for ${receipt}. Download or convert the font to record its source.`,
  );
}
