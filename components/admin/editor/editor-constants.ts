export interface EditorFontFamilyOption {
  readonly label: string;
  readonly value: string;
}

export interface EditorFontSizeOption {
  readonly label: string;
  readonly value: string;
}

export interface EditorColorOption {
  readonly label: string;
  readonly hex: string;
}

export const EDITOR_FONT_FAMILIES: readonly EditorFontFamilyOption[] = [
  { label: "Default (Inter)", value: "Inter, sans-serif" },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Georgia (Serif)", value: "Georgia, serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Monospace", value: "'Courier New', Courier, monospace" },
] as const;

export const EDITOR_FONT_SIZES: readonly EditorFontSizeOption[] = [
  { label: "12px - Kecil", value: "12px" },
  { label: "14px - Normal Kecil", value: "14px" },
  { label: "16px - Standar (Default)", value: "16px" },
  { label: "18px - Sedang", value: "18px" },
  { label: "20px - Cukup Besar", value: "20px" },
  { label: "24px - Subjudul", value: "24px" },
  { label: "30px - Judul Besar", value: "30px" },
] as const;

export const EDITOR_TEXT_COLORS: readonly EditorColorOption[] = [
  { label: "Hitam Pekat", hex: "#0F172A" },
  { label: "Abu Gelap", hex: "#334155" },
  { label: "Abu Muted", hex: "#64748B" },
  { label: "Burnt Amber", hex: "#D97706" },
  { label: "Dark Amber", hex: "#B45309" },
  { label: "Biru", hex: "#2563EB" },
  { label: "Hijau", hex: "#16A34A" },
  { label: "Merah", hex: "#DC2626" },
  { label: "Ungu", hex: "#9333EA" },
] as const;

export const EDITOR_HIGHLIGHT_COLORS: readonly EditorColorOption[] = [
  { label: "Kuning Stabilo", hex: "#FEF08A" },
  { label: "Hijau Stabilo", hex: "#BBF7D0" },
  { label: "Biru Stabilo", hex: "#BFDBFE" },
  { label: "Oranye Stabilo", hex: "#FED7AA" },
  { label: "Pink Stabilo", hex: "#FBCFE8" },
  { label: "Ungu Stabilo", hex: "#E9D5FF" },
] as const;

export interface HeadingOption {
  readonly label: string;
  readonly level: 0 | 1 | 2 | 3 | 4;
}

export const EDITOR_HEADING_OPTIONS: readonly HeadingOption[] = [
  { label: "Paragraf Normal", level: 0 },
  { label: "Judul Utama (H1)", level: 1 },
  { label: "Subjudul Besar (H2)", level: 2 },
  { label: "Subjudul Sedang (H3)", level: 3 },
  { label: "Subjudul Kecil (H4)", level: 4 },
] as const;
