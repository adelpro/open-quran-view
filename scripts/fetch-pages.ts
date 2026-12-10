/**
 * Fetches the QCF text packs from the Quran Foundation Content API.
 *
 * Each configured mushaf writes `pages.json` into its pack directory; run
 * `yarn generate:packs` (or `scripts/build-page-chunks.ts`) afterwards to split
 * it into one chunk per page and write `index.json` / `manifest.json`.
 */
import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import {
  fetchQfPage,
  getQfAccessToken,
  loadQfCredentials,
  QF_RATE_LIMIT_DELAY,
  sleep,
} from "./qf-api";
import { buildPage } from "./page-transform";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

interface MushafConfig {
  id: number;
  name: string;
  wordFields: string;
  outputDir: string;
}

const MUSHAF_CONFIGS: MushafConfig[] = [
  {
    // Both QCF layouts render the same page text from mushaf 1 with their
    // own fonts. Mushaf 19 changes the line breaks that hafs-v4 expects.
    id: 1,
    name: "Hafs QCF",
    wordFields: "code_v2,text_qpc_hafs,line_number,page_number,position",
    outputDir: join(ROOT, "src/data/packs/text/hafs-madani-604"),
  },
  {
    id: 5,
    name: "Hafs Unicode (QPC Hafs)",
    wordFields: "text_qpc_hafs,line_number,page_number,position",
    outputDir: join(ROOT, "src/data/packs/text/hafs-madani-604-unicode"),
  },
];

async function generatePagesForMushaf(
  config: MushafConfig,
  token: string,
  clientId: string,
) {
  console.log(`\n📖 Generating ${config.name}...`);

  const allPages = [];

  for (let pageNum = 1; pageNum <= 604; pageNum++) {
    try {
      const apiData = await fetchQfPage(pageNum, {
        token,
        clientId,
        mushaf: config.id,
        wordFields: config.wordFields,
      });

      allPages.push(
        buildPage(apiData, pageNum, (word) => ({
          text: (word.text as string) || (word.text_qpc_hafs as string),
          codeV2: word.code_v2 as string | undefined,
        })),
      );

      process.stdout.write(`\r  ${config.name}: ${pageNum}/604`);

      await sleep(QF_RATE_LIMIT_DELAY);
    } catch (error) {
      console.error(`  ❌ Error on page ${pageNum}:`, error);
      throw error;
    }
  }

  process.stdout.write(`\r  ${config.name}: Done!                    \n`);

  mkdirSync(config.outputDir, { recursive: true });

  const outputPath = join(config.outputDir, "pages.json");
  writeFileSync(outputPath, JSON.stringify(allPages, null, 2), "utf-8");

  console.log(`  ✅ Saved to ${outputPath}`);
  console.log(`  📊 Total pages: ${allPages.length}`);
}

async function main() {
  console.log("🚀 Starting page data generation for all text packs...\n");

  try {
    const credentials = loadQfCredentials();
    console.log("✅ Loaded environment variables\n");

    const token = await getQfAccessToken(credentials);
    console.log("✅ Got access token\n");

    for (const config of MUSHAF_CONFIGS) {
      await generatePagesForMushaf(config, token, credentials.clientId);
    }

    console.log("\n✨ All text packs generated successfully!");
  } catch (error) {
    console.error("\n❌ Error:", error);
    process.exit(1);
  }
}

main();
