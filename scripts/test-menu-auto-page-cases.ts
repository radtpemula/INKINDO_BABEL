// scripts/test-menu-auto-page-cases.ts
// Test cases 1-11 for automatic URL & page creation

import assert from "node:assert";
import { prisma } from "../lib/prisma";
import {
  generateAutoSlug,
} from "../lib/admin/navigation-slug-helper";
import {
  checkRouteCollision,
  isReservedSlug,
} from "../lib/security/reserved-routes";
import {
  createNavigationWithPageAction,
} from "../lib/admin/navigation-page-actions";
import {
  updateNavigationItemAction,
  deleteNavigationItemAction,
} from "../lib/admin/navigation-actions";
import { updateDynamicPageAction } from "../lib/admin/dynamic-page-actions";
import { getPublicDynamicPageBySlug } from "../lib/public/dynamic-pages";
import type { PageTemplate } from "../lib/admin/dynamic-page-types";

export async function runAutoPageChecks(): Promise<void> {
  // UJI 1: generateAutoSlug unit tests
  console.log("\n[Uji 1: Unit Test generateAutoSlug]");
  assert.strictEqual(generateAutoSlug("Visi Misi 2030"), "visi-misi-2030");
  assert.strictEqual(generateAutoSlug("  Layanan & Sertifikasi!!  "), "layanan-sertifikasi");
  assert.strictEqual(
    generateAutoSlug("Sejarah Singkat", { title: "Tentang Kami", path: "/tentang-kami" }),
    "tentang-kami/sejarah-singkat"
  );
  assert.strictEqual(
    generateAutoSlug("Konsultasi", { title: "Layanan Kami", path: "#" }),
    "layanan-kami/konsultasi"
  );
  console.log("  ✓ generateAutoSlug berhasil untuk menu utama, submenu standar, dan parent dropdown (#).");

  // UJI 2: checkRouteCollision unit tests
  console.log("\n[Uji 2: Unit Test checkRouteCollision & isReservedSlug]");
  assert.strictEqual(checkRouteCollision("api").isBlocked, true);
  assert.strictEqual(checkRouteCollision("babel-and-adt").isBlocked, true);
  assert.strictEqual(checkRouteCollision("tentang-kami/profil").isBlocked, true);
  assert.strictEqual(checkRouteCollision("regulasi/inkindo").isBlocked, true);
  assert.strictEqual(checkRouteCollision("tentang-kami/sejarah").isBlocked, false);
  assert.strictEqual(checkRouteCollision("layanan/sertifikasi").isBlocked, false);
  assert.strictEqual(checkRouteCollision("agenda-kegiatan").isBlocked, false);
  assert.strictEqual(isReservedSlug("tentang-kami/profil"), true);
  assert.strictEqual(isReservedSlug("tentang-kami/sejarah"), false);
  console.log("  ✓ checkRouteCollision memblokir rute fisik/sistem dan mengizinkan subpath dinamis baru.");

  // UJI 3: Create root menu with NEW_PAGE
  console.log("\n[Uji 3: createNavigationWithPageAction - Menu Utama + Halaman Baru]");
  const resRoot = await createNavigationWithPageAction({
    title: "Test Visi Misi 2030",
    destinationType: "NEW_PAGE",
    template: "ABOUT",
    category: "Profil",
  });
  assert.strictEqual(resRoot.success, true, resRoot.error);
  assert.ok(resRoot.data);
  assert.strictEqual(resRoot.data.destinationType, "NEW_PAGE");
  assert.strictEqual(resRoot.data.createdPageSlug, "test-visi-misi-2030");
  assert.strictEqual(resRoot.data.navigationItem.path, "/test-visi-misi-2030");

  const pageDb = await prisma.dynamicPage.findUnique({
    where: { slug: "test-visi-misi-2030" },
  });
  assert.ok(pageDb);
  assert.strictEqual(pageDb.isPublished, false, "Halaman baru harus default draft (isPublished: false).");
  assert.strictEqual(pageDb.template, "ABOUT");
  assert.strictEqual(pageDb.category, "Profil");
  console.log("  ✓ Menu utama dan DynamicPage draft atomik berhasil dibuat.");

  // UJI 4: Create submenu with NEW_PAGE
  console.log("\n[Uji 4: createNavigationWithPageAction - Submenu + Halaman Baru]");
  const parentMenu = await prisma.navigationItem.create({
    data: {
      title: "Test Informasi",
      path: "/test-informasi",
      sortOrder: 50,
      isActive: true,
    },
  });

  const resSub = await createNavigationWithPageAction({
    title: "Test Pengumuman Resmi",
    parentId: parentMenu.id,
    destinationType: "NEW_PAGE",
    template: "ARTICLE",
  });
  assert.strictEqual(resSub.success, true, resSub.error);
  assert.ok(resSub.data);
  assert.strictEqual(resSub.data.createdPageSlug, "test-informasi/test-pengumuman-resmi");
  assert.strictEqual(resSub.data.navigationItem.path, "/test-informasi/test-pengumuman-resmi");
  assert.strictEqual(resSub.data.navigationItem.parentId, parentMenu.id);
  console.log("  ✓ Submenu dengan path berjenjang (/parent/child) berhasil dibuat bersama DynamicPage.");

  // UJI 5: Collision protection
  console.log("\n[Uji 5: Proteksi Benturan Rute & Duplikasi]");
  const tkParent = await prisma.navigationItem.findFirst({
    where: { path: "/tentang-kami" },
  });
  if (tkParent) {
    const resCollision = await createNavigationWithPageAction({
      title: "Profil",
      parentId: tkParent.id,
      destinationType: "NEW_PAGE",
      template: "ABOUT",
    });
    assert.strictEqual(resCollision.success, false);
    assert.ok(resCollision.error?.includes("rute sistem yang dilindungi"));
  }

  const resDupPage = await createNavigationWithPageAction({
    title: "Test Visi Misi 2030",
    destinationType: "NEW_PAGE",
    template: "GENERAL",
  });
  assert.strictEqual(resDupPage.success, false);
  assert.ok(resDupPage.error?.includes("sudah digunakan"));
  console.log("  ✓ Benturan rute fisik dan duplikasi slug berhasil dicegah.");

  // UJI 6: DROPDOWN_ONLY menu
  console.log("\n[Uji 6: Menu Induk Dropdown Saja]");
  const resDropdown = await createNavigationWithPageAction({
    title: "Test Menu Dropdown Saja",
    destinationType: "DROPDOWN_ONLY",
  });
  assert.strictEqual(resDropdown.success, true, resDropdown.error);
  assert.strictEqual(resDropdown.data?.navigationItem.path, "#");

  const resLevel2Dropdown = await createNavigationWithPageAction({
    title: "Test Sub Dropdown Level 2",
    parentId: parentMenu.id,
    destinationType: "DROPDOWN_ONLY",
  });
  assert.strictEqual(resLevel2Dropdown.success, true, "Level 2 dropdown (#) harus diizinkan");
  assert.strictEqual(resLevel2Dropdown.data?.navigationItem.path, "#");

  const resBadDropdownLevel3 = await createNavigationWithPageAction({
    title: "Test Sub Dropdown Level 3",
    parentId: resLevel2Dropdown.data!.navigationItem.id,
    destinationType: "DROPDOWN_ONLY",
  });
  assert.strictEqual(resBadDropdownLevel3.success, false, "Level 3 tidak boleh dijadikan dropdown (#)");
  assert.ok(resBadDropdownLevel3.error?.includes("Tingkat 3"));
  console.log("  ✓ Menu dropdown (#) didukung pada Level 1 & 2, dan ditolak pada Level 3.");

  // UJI 7: CUSTOM_URL menu
  console.log("\n[Uji 7: Tautan Kustom / Eksternal]");
  const resExternal = await createNavigationWithPageAction({
    title: "Test LPSE Babel",
    destinationType: "CUSTOM_URL",
    customUrl: "https://lpse.babelprov.go.id",
  });
  assert.strictEqual(resExternal.success, true, resExternal.error);
  assert.strictEqual(resExternal.data?.navigationItem.target, "_blank");

  const resBadInternal = await createNavigationWithPageAction({
    title: "Test Admin Link",
    destinationType: "CUSTOM_URL",
    customUrl: "/babel-and-adt/rahasia",
  });
  assert.strictEqual(resBadInternal.success, false);
  assert.ok(resBadInternal.error?.includes("dilindungi"));
  console.log("  ✓ Tautan kustom eksternal/internal divalidasi dengan benar.");

  // UJI 8: EXISTING_PAGE menu
  console.log("\n[Uji 8: Hubungkan ke Halaman Website yang Sudah Ada]");
  const resLinkExisting = await createNavigationWithPageAction({
    title: "Test Menu Visi 2030 Duplikat Nav",
    parentId: parentMenu.id,
    destinationType: "EXISTING_PAGE",
    existingPageSlug: "test-visi-misi-2030",
  });
  assert.strictEqual(resLinkExisting.success, false);
  assert.ok(resLinkExisting.error?.includes("sudah digunakan oleh menu"));
  console.log("  ✓ Hubungkan ke halaman yang sudah ada memvalidasi duplikasi jalur navigasi.");

  // UJI 9: Edit judul menu tidak otomatis mengubah URL lama
  console.log("\n[Uji 9: Edit Judul Menu Tidak Merusak URL Lama]");
  const updateRes = await updateNavigationItemAction({
    id: resRoot.data!.navigationItem.id,
    title: "Test Visi Misi Baru 2035",
    path: resRoot.data!.navigationItem.path,
    target: "_self",
    isActive: true,
  });
  assert.strictEqual(updateRes.success, true);
  const updatedNav = await prisma.navigationItem.findUnique({
    where: { id: resRoot.data!.navigationItem.id },
  });
  assert.strictEqual(updatedNav?.title, "Test Visi Misi Baru 2035");
  assert.strictEqual(updatedNav?.path, "/test-visi-misi-2030", "URL tidak boleh berubah saat judul diedit!");
  console.log("  ✓ Edit judul menu mempertahankan URL lama tanpa broken links.");

  // UJI 10: Hapus menu tidak menghapus DynamicPage atau uploads
  console.log("\n[Uji 10: Hapus Menu Tidak Menghapus DynamicPage]");
  const deleteRes = await deleteNavigationItemAction(resRoot.data!.navigationItem.id);
  assert.strictEqual(deleteRes.success, true);
  const pageStillExists = await prisma.dynamicPage.findUnique({
    where: { slug: "test-visi-misi-2030" },
  });
  assert.ok(pageStillExists, "DynamicPage harus tetap ada di DB saat NavigationItem dihapus!");
  console.log("  ✓ Hapus menu hanya menghapus NavigationItem; DynamicPage tetap aman tersimpan.");

  // UJI 11: Render publik catch-all getPublicDynamicPageBySlug
  console.log("\n[Uji 11: Render Publik Dynamic Page]");
  const draftRender = await getPublicDynamicPageBySlug("test-visi-misi-2030");
  assert.strictEqual(draftRender, null, "Halaman draft tidak boleh dapat diakses publik.");

  await updateDynamicPageAction({
    id: pageStillExists.id,
    title: pageStillExists.title,
    slug: pageStillExists.slug,
    template: pageStillExists.template as PageTemplate,
    isPublished: true,
  });
  const publishedRender = await getPublicDynamicPageBySlug("test-visi-misi-2030");
  assert.ok(publishedRender, "Halaman yang sudah dipublikasikan harus dapat diakses publik.");
  assert.strictEqual(publishedRender.title, "Test Visi Misi 2030");
  assert.strictEqual(publishedRender.template, "ABOUT");
  console.log("  ✓ getPublicDynamicPageBySlug membedakan draft dan published page dengan tepat.");
}
