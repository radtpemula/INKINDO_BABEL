// scripts/test-hero-breadcrumb-cases.ts
import assert from "node:assert";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prisma } from "../lib/prisma";
import { getPublicNavigation } from "../lib/public/navigation";
import { resolveDynamicPageNavContext } from "../components/dynamic-pages/navigation-context";
import { TemplateRenderer } from "../components/dynamic-pages/TemplateRenderer";
import type { NavItem } from "../data/landing";
import type { PublicDynamicPage } from "../lib/public/dynamic-pages";

const SAMPLE_NAV: readonly NavItem[] = [
  {
    label: "Tentang Kami",
    href: "/tentang-kami/profil",
    subItems: [
      { label: "Profil INKINDO", href: "/tentang-kami/profil" },
      { label: "Profil Tes", href: "/tentang-kami/profil-tes" },
    ],
  },
  {
    label: "Layanan",
    href: "#",
    subItems: [
      {
        label: "Sertifikasi",
        href: "/layanan/sertifikasi",
        subItems: [
          { label: "Kualifikasi Besar", href: "/layanan/sertifikasi/kualifikasi-besar" },
        ],
      },
      {
        label: "Konsultasi",
        href: "#",
        subItems: [
          { label: "Klinik Anggota", href: "/layanan/konsultasi/klinik-anggota" },
        ],
      },
    ],
  },
  {
    label: "Kontak Langsung",
    href: "/kontak-langsung",
  },
];

function makeSamplePage(overrides: Partial<PublicDynamicPage>): PublicDynamicPage {
  return {
    id: "pg_test_1",
    title: "Judul Halaman Uji",
    slug: "judul-halaman-uji",
    template: "ABOUT",
    category: "Kategori Lama",
    excerpt: "Ringkasan singkat halaman.",
    rawContent: "<p>Konten uji.</p>",
    sanitizedHtml: "<p>Konten uji.</p>",
    isRichText: true,
    isSupported: true,
    customDataJson: {},
    coverImagePath: null,
    coverImageAlt: null,
    metaTitle: null,
    metaDescription: null,
    publishedAt: "2026-11-28",
    views: 0,
    ...overrides,
  };
}

export async function runHeroBreadcrumbChecks(): Promise<void> {
  // 1. Level 1 page
  const ctxL1 = resolveDynamicPageNavContext(SAMPLE_NAV, "kontak-langsung", "Kontak Resmi");
  assert.strictEqual(ctxL1.matchedLevel, 1);
  assert.strictEqual(ctxL1.rootLabel, "Kontak Langsung");
  assert.deepStrictEqual(ctxL1.breadcrumbs, [
    { label: "Beranda", href: "/" },
    { label: "Kontak Resmi", href: null, isCurrent: true },
  ]);
  console.log("  ✓ Cek 1: Halaman Level 1 menghasilkan label Level 1 dan breadcrumb Beranda -> Judul.");

  // 2. Level 2 page with linkable parent (menu title differs from page title/slug)
  const ctxL2 = resolveDynamicPageNavContext(SAMPLE_NAV, "/tentang-kami/profil-tes", "Profil Tes Lengkap");
  assert.strictEqual(ctxL2.matchedLevel, 2);
  assert.strictEqual(ctxL2.rootLabel, "Tentang Kami");
  assert.deepStrictEqual(ctxL2.breadcrumbs, [
    { label: "Beranda", href: "/" },
    { label: "Tentang Kami", href: "/tentang-kami/profil", target: undefined },
    { label: "Profil Tes Lengkap", href: null, isCurrent: true },
  ]);
  console.log("  ✓ Cek 2: Halaman Level 2 menampilkan Beranda -> Parent (link) -> Judul.");

  // 3. Shared URL between Level 1 and Level 2 prefers deeper Level 2 match
  const ctxShared = resolveDynamicPageNavContext(SAMPLE_NAV, "tentang-kami/profil", "Profil INKINDO");
  assert.strictEqual(ctxShared.matchedLevel, 2);
  assert.strictEqual(ctxShared.rootLabel, "Tentang Kami");
  assert.strictEqual(ctxShared.breadcrumbs.length, 3);
  console.log("  ✓ Cek 3: URL sama di Level 1 & Level 2 tetap mempertahankan parent di breadcrumb.");

  // 4. Level 3 with '#' parent & linkable Level 2 parent
  const ctxL3 = resolveDynamicPageNavContext(
    SAMPLE_NAV,
    "layanan/sertifikasi/kualifikasi-besar",
    "Kualifikasi Besar"
  );
  assert.strictEqual(ctxL3.matchedLevel, 3);
  assert.strictEqual(ctxL3.rootLabel, "Layanan");
  assert.deepStrictEqual(ctxL3.breadcrumbs, [
    { label: "Beranda", href: "/" },
    { label: "Layanan", href: null, target: undefined },
    { label: "Sertifikasi", href: "/layanan/sertifikasi", target: undefined },
    { label: "Kualifikasi Besar", href: null, isCurrent: true },
  ]);
  console.log("  ✓ Cek 4: Halaman Level 3 menampilkan 4 segmen dengan parent '#' non-link.");

  // 5. Unlinked page falls back cleanly without guessing parent from URL
  const ctxUnlinked = resolveDynamicPageNavContext(SAMPLE_NAV, "tentang-kami/halaman-tanpa-menu", "Halaman Mandiri");
  assert.strictEqual(ctxUnlinked.matchedLevel, null);
  assert.strictEqual(ctxUnlinked.rootLabel, null);
  assert.deepStrictEqual(ctxUnlinked.breadcrumbs, [
    { label: "Beranda", href: "/" },
    { label: "Halaman Mandiri", href: null, isCurrent: true },
  ]);
  console.log("  ✓ Cek 5: Halaman tanpa menu terkait fallback ke Beranda -> Judul tanpa tebakan slug.");

  // 6. SSR HTML check across all 5 templates: minimalist amber bar, single H1, aria-current, '#' non-link
  const templates: readonly PublicDynamicPage["template"][] = [
    "ABOUT",
    "ORGANIZATION",
    "ARTICLE",
    "SERVICES",
    "GENERAL",
  ];
  for (const tpl of templates) {
    const html = renderToStaticMarkup(
      React.createElement(TemplateRenderer, {
        page: makeSamplePage({
          template: tpl,
          slug: "layanan/konsultasi/klinik-anggota",
          title: "Klinik Anggota",
          customDataJson: tpl === "ORGANIZATION" ? { period: "2024-2029", decreeNumber: "SK-01" } : {},
        }),
        navItems: SAMPLE_NAV,
      })
    );
    assert.ok(html.includes("border-l-2 border-[#D97706]"), `${tpl}: harus memakai garis vertikal amber.`);
    assert.ok(html.includes("Layanan"), `${tpl}: harus menampilkan label Level 1.`);
    assert.ok(!html.includes("Kategori Lama"), `${tpl}: tidak boleh memakai category statis saat menu cocok.`);
    assert.ok(html.includes('aria-current="page"'), `${tpl}: harus memiliki aria-current="page".`);
    assert.ok(!html.includes('href="#"'), `${tpl}: parent '#' tidak boleh jadi link palsu.`);
    assert.strictEqual((html.match(/<h1[\s>]/g) ?? []).length, 1, `${tpl}: tepat 1 H1.`);
  }
  console.log("  ✓ Cek 6: Kelima template merender label amber minimalis, single H1, dan breadcrumb SSR valid.");

  // 7. Isolated DB integration: inactive menu & draft page visibility
  const prefix = `__test_hb_${Date.now()}`;
  const createdNavIds: string[] = [];
  const createdPageIds: string[] = [];

  try {
    const draftPage = await prisma.dynamicPage.create({
      data: {
        title: "Halaman Draf Uji",
        slug: `${prefix}/draf`,
        template: "GENERAL",
        content: "<p>Draf</p>",
        isPublished: false,
      },
    });
    createdPageIds.push(draftPage.id);

    const publishedPage = await prisma.dynamicPage.create({
      data: {
        title: "Halaman Terbit Uji",
        slug: `${prefix}/terbit`,
        template: "SERVICES",
        content: "<p>Terbit</p>",
        isPublished: true,
        publishedAt: new Date(),
      },
    });
    createdPageIds.push(publishedPage.id);

    const rootActive = await prisma.navigationItem.create({
      data: { title: "Menu Uji Aktif", path: "#", sortOrder: 900, isActive: true },
    });
    createdNavIds.push(rootActive.id);

    const subPublished = await prisma.navigationItem.create({
      data: {
        title: "Submenu Terbit",
        path: `/${prefix}/terbit`,
        parentId: rootActive.id,
        sortOrder: 0,
        isActive: true,
      },
    });
    createdNavIds.push(subPublished.id);

    const subDraft = await prisma.navigationItem.create({
      data: {
        title: "Submenu Draf",
        path: `/${prefix}/draf`,
        parentId: rootActive.id,
        sortOrder: 1,
        isActive: true,
      },
    });
    createdNavIds.push(subDraft.id);

    const rootInactive = await prisma.navigationItem.create({
      data: { title: "Menu Nonaktif", path: `/${prefix}/terbit`, sortOrder: 10, isActive: false },
    });
    createdNavIds.push(rootInactive.id);

    const publicNav = await getPublicNavigation();
    const ctxPub = resolveDynamicPageNavContext(publicNav, `${prefix}/terbit`, "Halaman Terbit Uji");
    assert.strictEqual(ctxPub.rootLabel, "Menu Uji Aktif");
    assert.strictEqual(ctxPub.breadcrumbs[1]?.href, null);

    const ctxHidden = resolveDynamicPageNavContext(publicNav, `${prefix}/draf`, "Halaman Draf Uji");
    assert.strictEqual(ctxHidden.matchedLevel, null);
    assert.strictEqual(ctxHidden.rootLabel, null);
    console.log("  ✓ Cek 7: Integrasi inkindo_test_db menghormati menu nonaktif dan halaman Draft.");
  } finally {
    if (createdNavIds.length > 0) {
      await prisma.navigationItem.deleteMany({ where: { id: { in: createdNavIds } } });
    }
    if (createdPageIds.length > 0) {
      await prisma.dynamicPage.deleteMany({ where: { id: { in: createdPageIds } } });
    }
    await prisma.$disconnect();
  }
}
