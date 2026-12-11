import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { vi } from "vitest";

function urlToDiskPath(url: string): string | null {
  if (url.startsWith("file:")) return fileURLToPath(url);
  try {
    const { pathname } = new URL(url);
    const marker = "/src/data/";
    const index = pathname.indexOf(marker);
    if (index === -1) return null;
    return join(process.cwd(), decodeURIComponent(pathname.slice(index + 1)));
  } catch {
    return null;
  }
}

/** Serves the committed files so loaders exercise the real packs on disk. */
export function serveDisk(): void {
  vi.stubGlobal("fetch", vi.fn(async (input: URL | string) => {
    const path = urlToDiskPath(String(input));
    if (!path || !existsSync(path)) {
      return new Response("not found", { status: 404 });
    }
    return new Response(readFileSync(path), { status: 200 });
  }));
}
