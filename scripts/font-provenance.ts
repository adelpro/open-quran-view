import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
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
  const acquisition = { sha256: fontSha256(font), source };
  mkdirSync(dirname(receipt), { recursive: true });
  writeFileSync(receipt, JSON.stringify(acquisition) + "\n");
}

export function readFontSource(
  receipt: string,
  sha256: string,
  previous?: Acquisition,
): string {
  if (existsSync(receipt)) {
    const recorded = JSON.parse(readFileSync(receipt, "utf8")) as Acquisition;
    if (recorded.sha256 === sha256 && recorded.source) return recorded.source;
  }
  if (previous?.sha256 === sha256 && previous.source) return previous.source;
  throw new Error(
    `No matching acquisition record for ${receipt}. Download or convert the font to record its source.`,
  );
}
