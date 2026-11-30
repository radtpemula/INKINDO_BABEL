// scripts/test-menu-page-integration-cases.ts
// Test cases for Menu & Dynamic Page UI/UX Integration

import assert from "node:assert";
import { prisma } from "../lib/prisma";
import {
  classifyNavigationDestination,
  type DynamicPageBasicInfo,
} from "../lib/admin/navigation-types";
import { isExactStaticRoute } from "../lib/security/reserved-routes";
import {
  getNavigationItemsAction,
  createNavigationItemAction,
  deleteNavigationItemAction,
} from "../lib/admin/navigation-actions";
import {
  createDynamicPageAction,
  deleteDynamicPageAction,
  checkDynamicPageReferencesAction,
  toggleDynamicPagePublishAction,
} from "../lib/admin/dynamic-page-actions";
import { createNavigationWithPageAction } from "../lib/admin/navigation-page-actions";
import { getPublicNavigation } from "../lib/public/navigation";

export async function runIntegrationCases(): Promise<void> {
  console.log("\n[Kasus 1]: Taksonomi & Klasifikasi Destinasi (classifyNavigationDestination)");
  ["#", ""].forEach((p) => assert.strictEqual(classifyNavigationDestination(p, null), "DROPDOWN_ONLY"));
  ["https://inkindo.org", "http://localhost:3000"].forEach((p) => assert.strictEqual(classifyNavigationDestination(p, null), "EXTERNAL_LINK"));
  ["/tentang-kami/struktur-organisasi", "/tentang-kami/profil", "/regulasi/inkindo"].forEach((p) => assert.strictEqual(classifyNavigationDestination(p, null), "STATIC_PAGE"));
  assert.strictEqual(isExactStaticRoute("/tentang-kami/struktur-organisasi"), true);

  const samplePageInfo: DynamicPageBasicInfo = {
    id: "page-sample-1",
    title: "Layanan Khusus",
    slug: "layanan/khusus",
    template: "SERVICES",
    isPublished: true,
  };
  assert.strictEqual(classifyNavigationDestination("/layanan/khusus", samplePageInfo), "DYNAMIC_PAGE");
  assert.strictEqual(classifyNavigationDestination("/custom/unmatched-route", null), "CUSTOM_INTERNAL");
  console.log("  ✓ Taksonomi 5 kategori destinasi terklasifikasi presisi.");

  console.log("\n[Kasus 2]: Batch Query & Lookup O(1) di getNavigationItemsAction");
  const createPageRes = await createDynamicPageAction({
    title: "Test Integrasi Page",
    slug: "layanan/test-integrasi",
    template: "ABOUT",
    content: "<!--inkindo-content:v1:html-->\n<p>Konten pengujian integrasi.</p>",
    excerpt: "Draf pengujian integrasi.",
    isPublished: false,
  });
  assert.ok(createPageRes.success && createPageRes.data, "Halaman uji harus berhasil dibuat.");
  const testPage = createPageRes.data;

  const createRootRes = await createNavigationItemAction({
    title: "Test Integrasi Root",
    path: "#",
    target: "_self",
    sortOrder: 99,
    isActive: true,
  });
  assert.ok(createRootRes.success && createRootRes.data, "Menu induk uji harus berhasil dibuat.");
  const rootNav = createRootRes.data;

  const createSubRes = await createNavigationItemAction({
    title: "Test Integrasi Sub",
    path: "/layanan/test-integrasi",
    target: "_self",
    parentId: rootNav.id,
    sortOrder: 0,
    isActive: true,
  });
  assert.ok(createSubRes.success && createSubRes.data, "Submenu uji harus berhasil dibuat.");
  const subNav = createSubRes.data;

  const getNavRes = await getNavigationItemsAction();
  assert.ok(getNavRes.success && getNavRes.data, "getNavigationItemsAction harus sukses.");
  const foundRoot = getNavRes.data.find((item) => item.id === rootNav.id);
  assert.ok(foundRoot, "Root menu harus ditemukan.");
  assert.strictEqual(foundRoot.destinationKind, "DROPDOWN_ONLY");
  assert.strictEqual(foundRoot.children.length, 1);

  const foundSub = foundRoot.children[0];
  assert.ok(foundSub, "Submenu harus ditemukan di children.");
  assert.strictEqual(foundSub.destinationKind, "DYNAMIC_PAGE");
  assert.ok(foundSub.pageInfo, "pageInfo harus ada.");
  assert.strictEqual(foundSub.pageInfo.id, testPage.id);
  assert.strictEqual(foundSub.pageInfo.template, "ABOUT");
  assert.strictEqual(foundSub.pageInfo.isPublished, false);
  console.log("  ✓ getNavigationItemsAction memetakan destinationKind dan pageInfo tanpa N+1.");

  console.log("\n[Kasus 3]: Hapus Menu Saja (Default) mempertahankan DynamicPage");
  const deleteSubOnlyRes = await deleteNavigationItemAction(subNav.id, { deletePage: false });
  assert.ok(deleteSubOnlyRes.success, "Hapus menu saja harus sukses.");

  const verifyNavDeleted = await prisma.navigationItem.findUnique({ where: { id: subNav.id } });
  assert.strictEqual(verifyNavDeleted, null, "NavigationItem harus terhapus.");

  const verifyPageRetained = await prisma.dynamicPage.findUnique({ where: { id: testPage.id } });
  assert.ok(verifyPageRetained, "DynamicPage TIDAK boleh terhapus saat deletePage: false.");
  console.log("  ✓ Hapus menu saja mempertahankan halaman dinamis.");

  console.log("\n[Kasus 4]: Hapus Menu & Halaman Sekaligus (deletePage: true)");
  const recreateSubRes = await createNavigationItemAction({
    title: "Test Integrasi Sub 2",
    path: "/layanan/test-integrasi",
    target: "_self",
    parentId: rootNav.id,
    sortOrder: 0,
    isActive: true,
  });
  assert.ok(recreateSubRes.success && recreateSubRes.data);
  const subNav2 = recreateSubRes.data;

  const deleteBothRes = await deleteNavigationItemAction(subNav2.id, { deletePage: true });
  assert.ok(deleteBothRes.success, "Hapus menu dan halaman sekaligus harus sukses.");

  const verifyNav2Deleted = await prisma.navigationItem.findUnique({ where: { id: subNav2.id } });
  assert.strictEqual(verifyNav2Deleted, null, "NavigationItem harus terhapus.");

  const verifyPageDeleted = await prisma.dynamicPage.findUnique({ where: { id: testPage.id } });
  assert.strictEqual(verifyPageDeleted, null, "DynamicPage harus ikut terhapus saat deletePage: true.");
  console.log("  ✓ Hapus menu + halaman berhasil secara atomik.");

  console.log("\n[Kasus 5]: Cross-Reference Guard (Penolakan Hapus Halaman jika Masih Dirujuk Menu Lain)");
  const createSharedPageRes = await createDynamicPageAction({
    title: "Test Shared Page",
    slug: "layanan/shared-page",
    template: "SERVICES",
    content: "<!--inkindo-content:v1:html-->\n<p>Halaman bersama.</p>",
    excerpt: "Shared page.",
    isPublished: true,
  });
  assert.ok(createSharedPageRes.success && createSharedPageRes.data);
  const sharedPage = createSharedPageRes.data;

  const createMenu1Res = await createNavigationItemAction({
    title: "Menu Shared 1",
    path: "/layanan/shared-page",
    target: "_self",
    parentId: rootNav.id,
    sortOrder: 0,
    isActive: true,
  });
  assert.ok(createMenu1Res.success && createMenu1Res.data);
  const menu1 = createMenu1Res.data;

  const createMenu2Res = await createNavigationItemAction({
    title: "Menu Shared 2",
    path: "/layanan/shared-page",
    target: "_self",
    parentId: rootNav.id,
    sortOrder: 1,
    isActive: true,
  });
  assert.ok(createMenu2Res.success && createMenu2Res.data);
  const menu2 = createMenu2Res.data;

  const deleteRejectedRes = await deleteNavigationItemAction(menu1.id, { deletePage: true });
  assert.strictEqual(deleteRejectedRes.success, false, "Harus menolak hapus halaman jika menu lain masih merujuk.");
  assert.ok(
    deleteRejectedRes.error?.includes("menu lain"),
    `Pesan galat harus menyebutkan penolakan karena menu lain: ${deleteRejectedRes.error}`
  );

  const verifyPageStillExists = await prisma.dynamicPage.findUnique({ where: { id: sharedPage.id } });
  assert.ok(verifyPageStillExists, "Halaman harus tetap ada karena penolakan.");

  const deleteMenu1OnlyRes = await deleteNavigationItemAction(menu1.id, { deletePage: false });
  assert.ok(deleteMenu1OnlyRes.success, "Hapus Menu 1 saja harus berhasil.");

  const deleteMenu2WithPageRes = await deleteNavigationItemAction(menu2.id, { deletePage: true });
  assert.ok(deleteMenu2WithPageRes.success, "Hapus Menu 2 beserta halaman kini harus sukses.");

  const verifySharedPageDeleted = await prisma.dynamicPage.findUnique({ where: { id: sharedPage.id } });
  assert.strictEqual(verifySharedPageDeleted, null, "Halaman harus terhapus setelah menu terakhir terhapus.");
  console.log("  ✓ Cross-reference guard berhasil melindungi halaman yang masih memiliki rujukan menu lain.");

  console.log("\n[Kasus 6]: Proteksi Rute Statis Bawaan Sistem");
  const createStaticMenuRes = await createNavigationItemAction({
    title: "Struktur Organisasi Bawaan",
    path: "/tentang-kami/struktur-organisasi",
    target: "_self",
    parentId: rootNav.id,
    sortOrder: 2,
    isActive: true,
  });
  assert.ok(createStaticMenuRes.success && createStaticMenuRes.data);
  const staticMenu = createStaticMenuRes.data;

  const deleteStaticRejectedRes = await deleteNavigationItemAction(staticMenu.id, { deletePage: true });
  assert.strictEqual(deleteStaticRejectedRes.success, false, "Harus menolak hapus halaman pada rute statis.");
  assert.ok(
    deleteStaticRejectedRes.error?.includes("tidak ditemukan"),
    `Pesan galat: ${deleteStaticRejectedRes.error}`
  );

  const deleteStaticMenuRes = await deleteNavigationItemAction(staticMenu.id, { deletePage: false });
  assert.ok(deleteStaticMenuRes.success, "Penghapusan menu rute statis harus berhasil.");
  assert.strictEqual(isExactStaticRoute("/tentang-kami/struktur-organisasi"), true);
  console.log("  ✓ Menu rute statis berhasil dihapus dengan aman tanpa menyentuh file fisik.");

  console.log("\n[Kasus 7]: Pengecekan Referensi Navigasi saat Hapus DynamicPage (checkDynamicPageReferencesAction)");
  const createRefPageRes = await createDynamicPageAction({
    title: "Test Page Ref Check",
    slug: "informasi/ref-check",
    template: "ARTICLE",
    content: "<!--inkindo-content:v1:html-->\n<p>Artikel referensi.</p>",
    excerpt: "Artikel ref.",
    isPublished: true,
  });
  assert.ok(createRefPageRes.success && createRefPageRes.data);
  const refPage = createRefPageRes.data;

  const createRefNavRes = await createNavigationItemAction({
    title: "Menu Ref Check",
    path: "/informasi/ref-check",
    target: "_self",
    parentId: rootNav.id,
    sortOrder: 3,
    isActive: true,
  });
  assert.ok(createRefNavRes.success && createRefNavRes.data);
  const refNav = createRefNavRes.data;

  const checkRefRes = await checkDynamicPageReferencesAction(refPage.id);
  assert.ok(checkRefRes.success && checkRefRes.data);
  assert.strictEqual(checkRefRes.data.referencingMenus.length, 1);
  assert.strictEqual(checkRefRes.data.referencingMenus[0]?.title, "Menu Ref Check");

  const deleteRefPageRes = await deleteDynamicPageAction(refPage.id);
  assert.ok(deleteRefPageRes.success, "Hapus halaman harus berhasil.");

  const verifyNavKept = await prisma.navigationItem.findUnique({ where: { id: refNav.id } });
  assert.ok(verifyNavKept, "NavigationItem TIDAK boleh dihapus secara diam-diam saat halaman dihapus.");

  await deleteNavigationItemAction(refNav.id);
  console.log("  ✓ checkDynamicPageReferencesAction mendeteksi referensi menu dan tidak menghapus menu diam-diam.");

  console.log("\n[Kasus 8]: Submenu + DynamicPage Draft langsung memiliki destinationKind DYNAMIC_PAGE & Edit Halaman");
  const createSubmenuDraftRes = await createNavigationWithPageAction({
    title: "Test Submenu Draft Langsung",
    parentId: rootNav.id,
    destinationType: "NEW_PAGE",
    template: "SERVICES",
  });
  assert.ok(createSubmenuDraftRes.success && createSubmenuDraftRes.data);
  const createdSubNav = createSubmenuDraftRes.data.navigationItem;

  assert.strictEqual(createdSubNav.destinationKind, "DYNAMIC_PAGE");
  assert.ok(createdSubNav.pageInfo);
  assert.strictEqual(createdSubNav.pageInfo.isPublished, false);
  assert.strictEqual(createdSubNav.pageInfo.template, "SERVICES");

  const navTreeAfterCreate = await getNavigationItemsAction();
  assert.ok(navTreeAfterCreate.success && navTreeAfterCreate.data);
  const reloadedRoot = navTreeAfterCreate.data.find((n) => n.id === rootNav.id);
  assert.ok(reloadedRoot);
  const reloadedSub = reloadedRoot.children.find((c) => c.id === createdSubNav.id);
  assert.ok(reloadedSub);
  assert.strictEqual(reloadedSub.destinationKind, "DYNAMIC_PAGE");
  assert.ok(reloadedSub.pageInfo);
  assert.strictEqual(reloadedSub.pageInfo.isPublished, false);

  const publicNavBefore = await getPublicNavigation();
  const publicFoundBefore = publicNavBefore
    .flatMap((p) => p.subItems || [])
    .find((s) => s.href === createdSubNav.path);
  assert.strictEqual(publicFoundBefore, undefined, "Submenu draft tidak boleh tampil di navbar publik.");

  const publishRes = await toggleDynamicPagePublishAction(createdSubNav.pageInfo.id, true);
  assert.ok(publishRes.success && publishRes.data?.isPublished === true);

  const navTreeAfterPublish = await getNavigationItemsAction();
  assert.ok(navTreeAfterPublish.success && navTreeAfterPublish.data);
  const rootAfterPublish = navTreeAfterPublish.data.find((n) => n.id === rootNav.id);
  const subAfterPublish = rootAfterPublish?.children.find((c) => c.id === createdSubNav.id);
  assert.ok(subAfterPublish?.pageInfo);
  assert.strictEqual(subAfterPublish.pageInfo.isPublished, true);
  assert.strictEqual(subAfterPublish.destinationKind, "DYNAMIC_PAGE");

  const publicNavAfter = await getPublicNavigation();
  const publicFoundAfter = publicNavAfter
    .flatMap((p) => p.subItems || [])
    .find((s) => s.href === createdSubNav.path);
  assert.ok(publicFoundAfter, "Submenu terbit harus tampil di navbar publik.");

  await deleteNavigationItemAction(createdSubNav.id, { deletePage: true });
  await deleteNavigationItemAction(rootNav.id);
  console.log("  ✓ Submenu draft langsung bertipe DYNAMIC_PAGE, link edit halaman siap, tersembunyi di publik, dan muncul saat terbit.");
}
