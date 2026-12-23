import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { expect, it } from "vitest";
import { checkPublishGate } from "../../scripts/check-publish-gate";

const source = { url: "https://example.com/data", license: "All rights reserved" };
const PACK = "hafs-tanzil-604";

function withManifest(
  manifest: unknown,
  run: (packsDir: string) => void,
  id = PACK,
): void {
  const packsDir = mkdtempSync(join(tmpdir(), "open-quran-view-publish-"));
  try {
    const pack = join(packsDir, "text", id);
    mkdirSync(pack, { recursive: true });
    writeFileSync(join(pack, "manifest.json"), JSON.stringify(manifest));
    run(packsDir);
  } finally {
    rmSync(packsDir, { recursive: true, force: true });
  }
}

it("blocks a private pack even if its sources are declared", () => {
  withManifest({ public: false, sources: [source] }, (packsDir) => {
    expect(() => checkPublishGate(packsDir)).toThrow(/hafs-tanzil-604.*public/i);
  });
});

it("accepts a public pack with declared source URLs and licences", () => {
  withManifest({ public: true, sources: [source] }, (packsDir) => {
    expect(checkPublishGate(packsDir)).toBe(1);
  });
});

it("blocks a public pack with no sources", () => {
  withManifest({ public: true, sources: [] }, (packsDir) => {
    expect(() => checkPublishGate(packsDir)).toThrow(/hafs-tanzil-604.*sources/i);
  });
});

it("blocks a source with a missing licence or a blank URL", () => {
  withManifest({ public: true, sources: [{ url: source.url }] }, (packsDir) => {
    expect(() => checkPublishGate(packsDir)).toThrow(/hafs-tanzil-604.*license/i);
  });
  withManifest({ public: true, sources: [{ ...source, url: " " }] }, (packsDir) => {
    expect(() => checkPublishGate(packsDir)).toThrow(/hafs-tanzil-604.*url/i);
  });
});

it("blocks a text pack that is not bundled", () => {
  withManifest({ public: true, sources: [source] }, (packsDir) => {
    const pack = join(packsDir, "text", "unbundled-test-604");
    mkdirSync(pack, { recursive: true });
    writeFileSync(
      join(pack, "manifest.json"),
      JSON.stringify({ public: true, sources: [source] }),
    );
    expect(() => checkPublishGate(packsDir)).toThrow(/unbundled-test-604/);
  });
});
