// lib/security/navigation-icons.ts
// Curated Lucide icons whitelist and validation for Navigation Level 1 menus

export interface CuratedNavIcon {
  readonly name: string;
  readonly label: string;
}

export const CURATED_NAV_ICONS: readonly CuratedNavIcon[] = [
  { name: "House", label: "Beranda" },
  { name: "Building2", label: "Organisasi" },
  { name: "Users", label: "Keanggotaan" },
  { name: "BriefcaseBusiness", label: "Layanan" },
  { name: "Newspaper", label: "Berita & Info" },
  { name: "Scale", label: "Regulasi" },
  { name: "Gavel", label: "Lelang & Hukum" },
  { name: "Handshake", label: "Mitra Kerja" },
  { name: "CircleHelp", label: "Konsultasi" },
  { name: "Phone", label: "Kontak" },
  { name: "FileText", label: "Dokumen" },
  { name: "Award", label: "Sertifikasi" },
  { name: "BookOpen", label: "Pustaka" },
  { name: "Calendar", label: "Agenda" },
  { name: "Globe", label: "Jejaring" },
  { name: "ShieldCheck", label: "Etika & Mutu" },
] as const;

export const VALID_NAV_ICON_NAMES: ReadonlySet<string> = new Set([
  ...CURATED_NAV_ICONS.map((i) => i.name),
  "Home",
  "HelpCircle",
]);

export function isValidNavIconName(name: string | null | undefined): boolean {
  if (!name) return false;
  return VALID_NAV_ICON_NAMES.has(name.trim());
}

export function sanitizeNavIconName(name: string | null | undefined): string | null {
  if (!name) return null;
  const trimmed = name.trim();
  if (VALID_NAV_ICON_NAMES.has(trimmed)) {
    if (trimmed === "Home") return "House";
    if (trimmed === "HelpCircle") return "CircleHelp";
    return trimmed;
  }
  return null;
}
