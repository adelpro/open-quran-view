import { afterEach, describe, expect, it, vi } from "vitest";
import { getCachedPage, prefetchPage } from "./data-loader";
import { clearCache, loadPage } from "./data-loader";
import { serveDisk } from "../test/serve-disk";

describe("getCachedPage and prefetchPage", () => {
  afterEach(() => {
    clearCache();
    vi.restoreAllMocks();
  });

  it("returns null for a page that was not loaded and invalid bounds", async () => {
    serveDisk();
    expect(getCachedPage("hafs-tanzil-unicode", 3)).toBeNull();
    expect(getCachedPage("hafs-tanzil-unicode", 0)).toBeNull();
    expect(getCachedPage("hafs-tanzil-unicode", 605)).toBeNull();
    expect(getCachedPage("hafs-tanzil-unicode", 1.5)).toBeNull();
  });

  it("returns the same Page object synchronously after loadPage or prefetchPage", async () => {
    serveDisk();
    const loaded = await loadPage("hafs-tanzil-unicode", 3);
    expect(getCachedPage("hafs-tanzil-unicode", 3)).toBe(loaded);

    await prefetchPage("hafs-tanzil-unicode", 4);
    const fetchesBefore = (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(getCachedPage("hafs-tanzil-unicode", 4)).not.toBeNull();
    await expect(loadPage("hafs-tanzil-unicode", 4)).resolves.toBe(getCachedPage("hafs-tanzil-unicode", 4));
    expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(fetchesBefore);
  });

  it("clearCache removes the cached page", async () => {
    serveDisk();
    await prefetchPage("hafs-tanzil-unicode", 2);
    expect(getCachedPage("hafs-tanzil-unicode", 2)).not.toBeNull();
    clearCache();
    expect(getCachedPage("hafs-tanzil-unicode", 2)).toBeNull();
  });
});
