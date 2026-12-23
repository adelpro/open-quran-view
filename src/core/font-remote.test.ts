import { afterEach, expect, it, vi } from "vitest";

vi.mock("./static/font-defaults", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./static/font-defaults")>();
  return {
    ...actual,
    // Simulate an unbundled font pack to exercise the remote CDN loader path.
    listFontVariants: (packId: string) =>
      packId === "qalun-text" ? [] : actual.listFontVariants(packId),
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  // The override lives on the global object so every entry bundle sees it.
  delete (globalThis as unknown as Record<string, unknown>)[
    "__openQuranViewDataBaseUrl"
  ];
});

function stubFontNetwork(seen: string[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: URL | string) => {
      const url = String(input);
      seen.push(url);
      if (url.endsWith("/manifest.json")) {
        return new Response(
          JSON.stringify({
            pack: "qalun-text",
            version: "1.0.0",
            format: 1,
            public: true,
            strategy: "single",
            role: "text",
            default: "kfgqpc-qalun-v30",
            variants: [
              {
                id: "kfgqpc-qalun-v30",
                family: "KFGQPC Qalun V3",
                label: "KFGQPC Qalun V3.0",
                file: "KFGQPC-Qalun-V30.ttf",
                format: "ttf",
                sha256: "x",
                bytes: 4,
                selectable: true,
                coverage: { required: 1, present: 1, missing: [] },
              },
            ],
            sources: [],
          }),
          { status: 200 },
        );
      }
      return new Response(new Uint8Array(4), { status: 200 });
    }),
  );
  vi.stubGlobal(
    "FontFace",
    class {
      constructor(
        public family: string,
        public source: unknown,
      ) {}
      load() {
        return Promise.resolve(this);
      }
    },
  );
}

it("loads an external layout's face from the base URL", async () => {
  vi.resetModules();
  const seen: string[] = [];
  stubFontNetwork(seen);
  const { setDataBaseUrl } = await import("./packs");
  const { loadFont } = await import("./font-loader");

  setDataBaseUrl("https://cdn.test/packs/");
  await loadFont("qalun-madani-unicode", 1);

  expect(seen[0]).toMatch(/qalun-text\/manifest\.json$/);
  expect(seen[1]).toBe(
    "https://cdn.test/packs/qalun-text/KFGQPC-Qalun-V30.ttf",
  );
});

it("names setDataBaseUrl when an external face has no base", async () => {
  vi.resetModules();
  stubFontNetwork([]);
  const { loadFont } = await import("./font-loader");

  await expect(loadFont("qalun-madani-unicode", 1)).rejects.toThrow(
    /setDataBaseUrl/,
  );
});
