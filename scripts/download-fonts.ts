import { existsSync, mkdirSync, statSync, writeFileSync } from "fs";
import { join } from "path";
import { fontReceipt, recordFontSource } from "./font-provenance";
import { fontSourceUrl, QCF_FONT_SOURCES } from "./font-sources";
import { FONT_PACKS_DIR } from "./read-font-pack-manifests";

const PARALLELISM = 8;
type QcfSource = (typeof QCF_FONT_SOURCES)[keyof typeof QCF_FONT_SOURCES];

async function downloadFile(
  url: string,
  outputPath: string,
  receipt: string,
): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) return false;
    const bytes = Buffer.from(await response.arrayBuffer());
    recordFontSource(receipt, bytes, url);
    writeFileSync(outputPath, bytes);
    return true;
  } catch {
    return false;
  }
}

async function downloadPageFonts(
  pack: string,
  source: QcfSource,
  platform: "web" | "rn",
): Promise<void> {
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;
  mkdirSync(join(FONT_PACKS_DIR, pack, platform), { recursive: true });

  const jobs = Array.from({ length: 604 }, (_, index) => {
    const page = index + 1;
    const file = source.files[platform](page);
    const outputPath = join(FONT_PACKS_DIR, pack, file);
    const url = fontSourceUrl(source.upstream[platform], page);
    const receipt = fontReceipt(pack, file);
    const needsFetch = !(existsSync(outputPath) && statSync(outputPath).size > 0);
    return { url, outputPath, receipt, needsFetch };
  });
  skipped = jobs.filter((job) => !job.needsFetch).length;

  let nextIndex = 0;
  let lastReported = 0;
  async function worker(): Promise<void> {
    while (nextIndex < jobs.length) {
      const job = jobs[nextIndex++];
      if (!job.needsFetch) continue;
      const success = await downloadFile(job.url, job.outputPath, job.receipt);
      if (success) downloaded++;
      else failed++;

      const done = downloaded + failed;
      if (done - lastReported >= 16) {
        lastReported = done;
        process.stdout.write(
          `\r  Downloading ${pack}/${platform}: ${done}/${jobs.length - skipped} (${downloaded} new, ${skipped} cached, ${failed} failed)`,
        );
      }
    }
  }

  await Promise.all(Array.from({ length: PARALLELISM }, () => worker()));
  console.log(`\n  ${pack}/${platform}: ${downloaded} new, ${skipped} cached, ${failed} failed`);
}

async function main(): Promise<void> {
  console.log("Downloading WOFF2 (web) and TTF (React Native) page fonts.");
  for (const [pack, source] of Object.entries(QCF_FONT_SOURCES)) {
    await downloadPageFonts(pack, source, "web");
    await downloadPageFonts(pack, source, "rn");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
