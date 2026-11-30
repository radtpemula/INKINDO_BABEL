// scripts/test-about-sidebar-nav-cases.ts
// Test cases for AboutSidebarNav matching, 3-level tree, active markers, and fallback

import assert from "node:assert";
import type { NavItem } from "../data/landing";
import {
  normalizeNavigationPath,
  findMatchingNavGroup,
} from "../components/dynamic-pages/AboutSidebarNav";
import { getPublicNavigation } from "../lib/public/navigation";
import { prisma } from "../lib/prisma";

export async function runAboutSidebarNavChecks(): Promise<void> {
  console.log("Menjalankan Pengujian Sidebar Otomatis Template ABOUT...");

  // Cek 1: normalizeNavigationPath
  console.log("Cek 1: Normalisasi path navigasi...");
  assert.strictEqual(normalizeNavigationPath("/tentang-kami/sejarah/"), "/tentang-kami/sejarah");
  assert.strictEqual(normalizeNavigationPath("tentang-kami/sejarah"), "/tentang-kami/sejarah");
  assert.strictEqual(normalizeNavigationPath("/TENTANG-KAMI/PROFIL/"), "/tentang-kami/profil");
  assert.strictEqual(normalizeNavigationPath("/path?foo=1&bar=2#heading"), "/path");
  assert.strictEqual(normalizeNavigationPath("#"), "#");
  assert.strictEqual(normalizeNavigationPath(""), "");
  assert.strictEqual(normalizeNavigationPath(null), "");
  assert.strictEqual(normalizeNavigationPath(undefined), "");
  assert.strictEqual(normalizeNavigationPath("https://inkindo.org"), "https://inkindo.org");
  console.log("✓ Cek 1: Normalisasi path berhasil.");

  // Fixture Tree 3 Tingkat
  const fixtureNavItems: readonly NavItem[] = [
    {
      label: "Beranda",
      href: "/",
      target: "_self",
    },
    {
      label: "Tentang Kami",
      href: "/tentang-kami/profil",
      target: "_self",
      subItems: [
        {
          label: "Profil Organisasi",
          href: "/tentang-kami/profil",
          target: "_self",
        },
        {
          label: "Sejarah & Visi",
          href: "/tentang-kami/sejarah-visi",
          target: "_self",
        },
        {
          label: "Struktur Organisasi",
          href: "#",
          target: "_self",
          subItems: [
            {
              label: "Dewan Pengurus",
              href: "/tentang-kami/struktur/dewan-pengurus",
              target: "_self",
            },
            {
              label: "Badan Kehormatan",
              href: "/tentang-kami/struktur/badan-kehormatan",
              target: "_blank",
            },
          ],
        },
      ],
    },
    {
      label: "Layanan",
      href: "#",
      target: "_self",
      subItems: [
        {
          label: "Sertifikasi",
          href: "/layanan/sertifikasi",
          target: "_self",
        },
      ],
    },
  ];

  // Cek 2: Pencocokan Level 1
  console.log("Cek 2: Pencocokan kelompok dari Level 1...");
  const matchL1 = findMatchingNavGroup(fixtureNavItems, "/");
  assert.ok(matchL1, "Harus menemukan root Beranda.");
  assert.strictEqual(matchL1.label, "Beranda");
  console.log("✓ Cek 2: Level 1 matched.");

  // Cek 3: Pencocokan Level 2
  console.log("Cek 3: Pencocokan kelompok dari Level 2...");
  const matchL2 = findMatchingNavGroup(fixtureNavItems, "tentang-kami/sejarah-visi");
  assert.ok(matchL2, "Harus menemukan root Tentang Kami.");
  assert.strictEqual(matchL2.label, "Tentang Kami");
  console.log("✓ Cek 3: Level 2 matched.");

  // Cek 4: Pencocokan Level 3 (Grandchild)
  console.log("Cek 4: Pencocokan kelompok dari Level 3 (grandchild)...");
  const matchL3 = findMatchingNavGroup(fixtureNavItems, "/tentang-kami/struktur/badan-kehormatan");
  assert.ok(matchL3, "Harus menemukan root Tentang Kami untuk Level 3.");
  assert.strictEqual(matchL3.label, "Tentang Kami");
  console.log("✓ Cek 4: Level 3 matched.");

  // Cek 5: Halaman tidak terhubung (unlinked page) -> null
  console.log("Cek 5: Halaman tidak terdaftar harus mengembalikan null (tanpa salah tebak)...");
  const matchUnlinked = findMatchingNavGroup(fixtureNavItems, "halaman-bebas-tanpa-menu");
  assert.strictEqual(matchUnlinked, null, "Halaman tanpa menu wajib mengembalikan null.");
  const matchSimilar = findMatchingNavGroup(fixtureNavItems, "tentang-kami-lain/sejarah");
  assert.strictEqual(matchSimilar, null, "Slug mirip tidak boleh salah cocok.");
  console.log("✓ Cek 5: Unlinked & false-guessing protection terverifikasi.");

  // Cek 6: Dropdown # tidak boleh cocok sebagai halaman
  console.log("Cek 6: Dropdown '#' tidak boleh cocok sebagai halaman aktif...");
  const matchHash = findMatchingNavGroup(fixtureNavItems, "#");
  assert.strictEqual(matchHash, null, "Path '#' tidak boleh cocok sebagai halaman.");
  console.log("✓ Cek 6: Dropdown # terproteksi.");

  // Cek 7: Database integration di inkindo_test_db
  console.log("Cek 7: Integrasi database & filter draft di inkindo_test_db...");

  // Buat menu uji di inkindo_test_db
  const testRoot = await prisma.navigationItem.create({
    data: {
      title: "Test Grup Tentang Kami",
      path: "/test-about/profil",
      sortOrder: 99,
      isActive: true,
    },
  });

  const testSubPublished = await prisma.navigationItem.create({
    data: {
      title: "Test Sub Terbit",
      path: "/test-about/sub-terbit",
      sortOrder: 1,
      isActive: true,
      parentId: testRoot.id,
    },
  });

  const testSubDraft = await prisma.navigationItem.create({
    data: {
      title: "Test Sub Draf",
      path: "/test-about/sub-draf",
      sortOrder: 2,
      isActive: true,
      parentId: testRoot.id,
    },
  });

  // Buat 1 halaman terbit dan 1 halaman draf
  await prisma.dynamicPage.create({
    data: {
      title: "Test Sub Terbit",
      slug: "test-about/sub-terbit",
      template: "ABOUT",
      isPublished: true,
      publishedAt: new Date(),
      content: "<!--inkindo-content:v1:html--><p>Konten terbit.</p>",
    },
  });

  await prisma.dynamicPage.create({
    data: {
      title: "Test Sub Draf",
      slug: "test-about/sub-draf",
      template: "ABOUT",
      isPublished: false,
      publishedAt: null,
      content: "<!--inkindo-content:v1:html--><p>Konten draf.</p>",
    },
  });

  // Query navigasi publik
  const publicNav = await getPublicNavigation();
  const foundTestRoot = publicNav.find((item) => item.label === "Test Grup Tentang Kami");
  assert.ok(foundTestRoot, "Menu root uji harus ada di navigasi publik.");
  assert.ok(foundTestRoot.subItems, "Subitems harus ada.");

  // Pastikan subitem yang terbit ada, sedangkan draf difilter keluar
  const hasPublished = foundTestRoot.subItems.some((s) => s.label === "Test Sub Terbit");
  const hasDraft = foundTestRoot.subItems.some((s) => s.label === "Test Sub Draf");
  assert.strictEqual(hasPublished, true, "Submenu halaman terbit harus ada di publik.");
  assert.strictEqual(hasDraft, false, "Submenu halaman draf wajib tersembunyi dari publik.");

  // Uji findMatchingNavGroup pada hasil kueri publik
  const matchedFromDb = findMatchingNavGroup(publicNav, "test-about/sub-terbit");
  assert.ok(matchedFromDb, "Harus menemukan grup navigasi dari DB.");
  assert.strictEqual(matchedFromDb.label, "Test Grup Tentang Kami");

  // Halaman draf yang tidak ada di publik navigasi tidak akan menampilkan grup publik
  const matchedDraft = findMatchingNavGroup(publicNav, "test-about/sub-draf");
  assert.strictEqual(matchedDraft, null, "Halaman draf tidak boleh cocok pada navigasi publik.");

  // Bersihkan data uji di inkindo_test_db
  await prisma.navigationItem.deleteMany({
    where: {
      id: { in: [testRoot.id, testSubPublished.id, testSubDraft.id] },
    },
  });
  await prisma.dynamicPage.deleteMany({
    where: {
      slug: { in: ["test-about/sub-terbit", "test-about/sub-draf"] },
    },
  });

  console.log("✓ Cek 7: Integrasi database & filter draft berhasil.");
}
