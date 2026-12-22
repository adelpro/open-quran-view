/**
 * Shared hex palette for tajweed/ahkam rule classes across riwayat.
 *
 * Adding a new riwaya imports colours from this module instead of copying hex
 * literals or coupling to another riwaya's rule map. Hosts showing swatches
 * should keep these exact values and add a neutral 1px border ring so lower-
 * contrast hues remain distinguishable on light paper (#fffdf9) and dark
 * surfaces (#201c18, #000000).
 */
export const AHKAM_PALETTE = {
  // Shared semantic palette (Warsh classes and cross-riwaya rules)
  madd: "#e0a63c",
  ghunnah: "#58b4ae",
  qalqalah: "#d96a6a",
  idgham: "#8f7fd4",
  ikhfa: "#6a9fd9",
  iqlab: "#1967d2",
  hamz: "#357a1c",
  taqlil: "#b84a0c",
  lamRaa: "#1d4f91",

  // Hafs-specific colours retained for backward compatibility with cpfair packs
  hafsMaddNatural: "#0b8043",
  hafsMaddSecondary: "#e37400",
  hafsGhunnah: "#1e8e3e",
  hafsQalqalah: "#d01884",
  hafsIdgham: "#c5221f",
  hafsIdghamShafawi: "#b06000",
  hafsIkhfa: "#8430ce",
} as const;

export type AhkamPaletteKey = keyof typeof AHKAM_PALETTE;
