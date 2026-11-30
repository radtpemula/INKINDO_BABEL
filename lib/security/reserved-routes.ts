// lib/security/reserved-routes.ts
// Protected system paths and validation for dynamic pages and custom menus

export const SYSTEM_PREFIX_ROUTES: readonly string[] = [
  "babel-and-adt",
  "api",
  "login",
  "admin",
  "images",
  "uploads",
  "public",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
];

export const RESERVED_TOP_LEVEL_SLUGS: readonly string[] = SYSTEM_PREFIX_ROUTES;

export const RESERVED_PREFIX_ROUTES: readonly string[] = [
  ...SYSTEM_PREFIX_ROUTES,
  "berita-informasi/rilis-berita",
  "berita-informasi/karya-anggota",
];

export const EXACT_STATIC_ROUTES: readonly string[] = [
  "",
  "login",
  "hubungi-kami",
  "klinik-konsultasi",
  "tentang-kami",
  "tentang-kami/profil",
  "tentang-kami/visi-misi",
  "tentang-kami/struktur-organisasi",
  "regulasi",
  "regulasi/inkindo",
  "regulasi/jasa-konsultansi",
  "regulasi/terkait",
  "berita-informasi",
  "berita-informasi/agenda-kegiatan",
  "berita-informasi/live-streaming",
  "berita-informasi/publikasi",
  "berita-informasi/galeri",
  "berita-informasi/e-magazine",
  "berita-informasi/digital-library",
  "berita-informasi/dpn-inkindo",
  "berita-informasi/rilis-berita",
  "berita-informasi/karya-anggota",
  "info-lelang",
  "info-lelang/lkpp",
  "info-lelang/lainnya",
  "anggota",
  "anggota/pendaftaran",
  "anggota/perpanjangan",
  "anggota/terdaftar",
  "mitra-kerja",
  "mitra-kerja/ketentuan",
  "mitra-kerja/daftar",
  "mitra-kerja/login",
  "mitra-kerja/terdaftar",
];

export function normalizeSlug(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
}

export interface RouteCollisionResult {
  readonly isBlocked: boolean;
  readonly reason?: string;
}

export function checkRouteCollision(slug: string): RouteCollisionResult {
  const normalized = normalizeSlug(slug);
  if (!normalized) {
    return { isBlocked: true, reason: "Slug tidak boleh kosong." };
  }
  const topSegment = normalized.split("/")[0];
  if (SYSTEM_PREFIX_ROUTES.includes(topSegment)) {
    return { isBlocked: true, reason: `Segmen "${topSegment}" adalah rute sistem inti yang dilindungi.` };
  }
  for (const prefix of RESERVED_PREFIX_ROUTES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      return { isBlocked: true, reason: `Jalur "${normalized}" berada di bawah area khusus yang dilindungi.` };
    }
  }
  if (EXACT_STATIC_ROUTES.includes(normalized)) {
    return { isBlocked: true, reason: `Rute "/${normalized}" sudah digunakan oleh halaman statis bawaan sistem.` };
  }
  return { isBlocked: false };
}

export function isReservedSlug(slug: string): boolean {
  return checkRouteCollision(slug).isBlocked;
}

export function isExactStaticRoute(path: string): boolean {
  const normalized = normalizeSlug(path);
  return EXACT_STATIC_ROUTES.includes(normalized);
}

export function isValidSlugFormat(slug: string): boolean {
  const clean = normalizeSlug(slug);
  if (!clean || clean.length > 191) {
    return false;
  }
  // Lowercase letters, numbers, hyphens, and single slashes for hierarchy
  return /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(clean);
}
