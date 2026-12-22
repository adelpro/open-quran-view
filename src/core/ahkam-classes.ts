import { getLayout, type Riwaya } from "../registry";
import { AHKAM_PALETTE } from "./ahkam-palette";

/**
 * One visual ahkam colour class for a specific riwaya.
 *
 * `rules` lists the raw `word.tajweed` rule ids painted with `color`. Writing
 * marks (`hamzat_wasl`, `lam_shamsiyyah`, `silent`) and uncoloured lexical
 * marks (`ishmam`) are intentionally omitted.
 */
export interface AhkamColorClass {
  riwaya: Riwaya;
  id: string;
  color: string;
  ar: string;
  en: string;
  rules: readonly string[];
}

/**
 * Layouts whose bundled text packs carry per-word `tajweed` ahkam ranges.
 * Print-only twins (`hafs-madani-unicode`, `warsh-azraq-madani-unicode`) and
 * opt-in riwayat carry no ahkam layer.
 */
const AHKAM_LAYOUT_IDS: ReadonlySet<string> = new Set([
  "hafs-tanzil-unicode",
  "warsh-azraq-qud-unicode",
]);

/** Ordered colour classes for Hafs (`hafs-tanzil-unicode`). */
export const HAFS_AHKAM_CLASSES: readonly AhkamColorClass[] = [
  {
    riwaya: "hafs",
    id: "madd_natural",
    color: AHKAM_PALETTE.hafsMaddNatural,
    ar: "مد طبيعي ولازم",
    en: "Natural & Necessary Madd",
    rules: ["madd_2", "madd_6"],
  },
  {
    riwaya: "hafs",
    id: "madd_secondary",
    color: AHKAM_PALETTE.hafsMaddSecondary,
    ar: "مد فرعي",
    en: "Secondary Madd",
    rules: ["madd_246", "madd_muttasil", "madd_munfasil"],
  },
  {
    riwaya: "hafs",
    id: "ghunnah",
    color: AHKAM_PALETTE.hafsGhunnah,
    ar: "غنة",
    en: "Ghunnah",
    rules: ["ghunnah"],
  },
  {
    riwaya: "hafs",
    id: "qalqalah",
    color: AHKAM_PALETTE.hafsQalqalah,
    ar: "قلقلة",
    en: "Qalqalah",
    rules: ["qalqalah"],
  },
  {
    riwaya: "hafs",
    id: "idgham",
    color: AHKAM_PALETTE.hafsIdgham,
    ar: "إدغام",
    en: "Idgham",
    rules: ["idghaam_ghunnah", "idghaam_no_ghunnah"],
  },
  {
    riwaya: "hafs",
    id: "idgham_shafawi",
    color: AHKAM_PALETTE.hafsIdghamShafawi,
    ar: "إدغام شفوي ومتجانس",
    en: "Labial & Assimilated Idgham",
    rules: ["idghaam_shafawi", "idghaam_mutajanisayn", "idghaam_mutaqaribayn"],
  },
  {
    riwaya: "hafs",
    id: "ikhfa",
    color: AHKAM_PALETTE.hafsIkhfa,
    ar: "إخفاء",
    en: "Ikhfa",
    rules: ["ikhfa", "ikhfa_shafawi"],
  },
  {
    riwaya: "hafs",
    id: "iqlab",
    color: AHKAM_PALETTE.iqlab,
    ar: "إقلاب",
    en: "Iqlab",
    rules: ["iqlab"],
  },
];

/**
 * Ordered colour classes for Warsh al-Azraq (`warsh-azraq-qud-unicode`).
 *
 * Order matches the pack's `ahkamPrecedence` (highest priority first). All
 * ten Warsh madd rules — including `madd_muttasil` and `madd_munfasil` — map
 * to `AHKAM_PALETTE.madd` instead of borrowing Hafs's `#e37400`.
 * `ishmam` is deliberately omitted because it stays uncoloured.
 */
export const WARSH_AHKAM_CLASSES: readonly AhkamColorClass[] = [
  {
    riwaya: "warsh",
    id: "taqlil",
    color: AHKAM_PALETTE.taqlil,
    ar: "تقليل وإمالة",
    en: "Taqlil & Imalah",
    rules: ["taqlil", "imala"],
  },
  {
    riwaya: "warsh",
    id: "hamz",
    color: AHKAM_PALETTE.hamz,
    ar: "نقل وإبدال وتسهيل",
    en: "Naql, Ibdal & Tashil",
    rules: ["naql", "ibdal_hamza", "tashil"],
  },
  {
    riwaya: "warsh",
    id: "lam_raa",
    color: AHKAM_PALETTE.lamRaa,
    ar: "لام وراء",
    en: "Lam & Raa",
    rules: ["warsh_lam_taghliz", "warsh_raa_tarqeeq"],
  },
  {
    riwaya: "warsh",
    id: "qalqalah",
    color: AHKAM_PALETTE.qalqalah,
    ar: "قلقلة",
    en: "Qalqalah",
    rules: ["qalqala_sughra", "qalqala_kubra", "qalqala_akbar"],
  },
  {
    riwaya: "warsh",
    id: "iqlab",
    color: AHKAM_PALETTE.iqlab,
    ar: "إقلاب",
    en: "Iqlab",
    rules: ["iqlab"],
  },
  {
    riwaya: "warsh",
    id: "ikhfa",
    color: AHKAM_PALETTE.ikhfa,
    ar: "إخفاء",
    en: "Ikhfa",
    rules: ["ikhfaa", "ikhfaa_shafawi"],
  },
  {
    riwaya: "warsh",
    id: "idgham",
    color: AHKAM_PALETTE.idgham,
    ar: "إدغام",
    en: "Idgham",
    rules: [
      "idgham_bi_ghunnah",
      "idgham_bila_ghunnah",
      "idgham_shafawi",
      "idgham_mutajanisayn_kamil",
      "idgham_mutajanisayn_naqis",
      "idgham_mutaqaribayn",
    ],
  },
  {
    riwaya: "warsh",
    id: "ghunnah",
    color: AHKAM_PALETTE.ghunnah,
    ar: "غنة",
    en: "Ghunnah",
    rules: ["ghunnah_mushaddadah"],
  },
  {
    riwaya: "warsh",
    id: "madd",
    color: AHKAM_PALETTE.madd,
    ar: "مد",
    en: "Madd",
    rules: [
      "madd_muttasil",
      "madd_munfasil",
      "madd_lazim",
      "madd_arid_lissukun",
      "madd_leen",
      "madd_silah",
      "madd_badal",
      "madd_mim_al_jam",
      "madd_leen_mahmuz",
      "madd_yaa_zawaid",
    ],
  },
];

/** Per-riwaya ahkam colour classes exported from `open-quran-view/core`. */
export const AHKAM_COLOR_CLASSES: Readonly<
  Partial<Record<Riwaya, readonly AhkamColorClass[]>>
> = {
  hafs: HAFS_AHKAM_CLASSES,
  warsh: WARSH_AHKAM_CLASSES,
};

function buildRuleColorMap(
  classes: readonly AhkamColorClass[],
): Readonly<Record<string, string>> {
  const map: Record<string, string> = {};
  for (const entry of classes) {
    for (const rule of entry.rules) {
      map[rule] = entry.color;
    }
  }
  return map;
}

const RULE_COLORS_BY_RIWAYA: Readonly<
  Partial<Record<Riwaya, Readonly<Record<string, string>>>>
> = {
  hafs: buildRuleColorMap(HAFS_AHKAM_CLASSES),
  warsh: buildRuleColorMap(WARSH_AHKAM_CLASSES),
};

/** Returns the rule-id -> hex colour lookup for a specific riwaya, if any. */
export function getAhkamRuleColors(
  riwaya?: Riwaya,
): Readonly<Record<string, string>> | undefined {
  return riwaya ? RULE_COLORS_BY_RIWAYA[riwaya] : undefined;
}

/** True only when the layout ships a word-level ahkam layer. */
export function layoutHasAhkam(layoutId: string): boolean {
  return AHKAM_LAYOUT_IDS.has(layoutId);
}

/**
 * Returns the ordered ahkam colour classes for `layoutId`, or `[]` for
 * print-only editions and riwayat without an ahkam layer.
 */
export function getAhkamClassesForLayout(
  layoutId: string,
): readonly AhkamColorClass[] {
  if (!layoutHasAhkam(layoutId)) return [];
  const riwaya = getLayout(layoutId)?.riwaya;
  return riwaya ? (AHKAM_COLOR_CLASSES[riwaya] ?? []) : [];
}
