// scripts/test-dynamic-navigation-nav.ts
// Test cases for Menu & Submenu Navigation system

import assert from "node:assert";
import { prisma } from "../lib/prisma";
import {
  getNavigationItemsAction,
  createNavigationItemAction,
  updateNavigationItemAction,
  deleteNavigationItemAction,
  toggleNavigationActiveAction,
  reorderNavigationItemsAction,
} from "../lib/admin/navigation-actions";
import { importDefaultNavigationAction } from "../lib/admin/navigation-import";
import { getPublicNavigation } from "../lib/public/navigation";
import { navigationLinks } from "../data/landing";
import { runCheck, type CheckCounter } from "./test-upload-on-submit-harness";

export async function runNavigationChecks(counter: CheckCounter): Promise<void> {
  let parentId = "";
  let childId = "";

  await runCheck(counter, "Nav 1: Create top-level navigation item", async () => {
    const res = await createNavigationItemAction({
      title: "Layanan Khusus",
      path: "/layanan-khusus",
      target: "_self",
      sortOrder: 99,
      isActive: true,
    });
    assert.strictEqual(res.success, true, res.error);
    assert.ok(res.data?.id);
    parentId = res.data.id;

    const inDb = await prisma.navigationItem.findUnique({ where: { id: parentId } });
    assert.strictEqual(inDb?.title, "Layanan Khusus");
    assert.strictEqual(inDb?.parentId, null);
  });

  await runCheck(counter, "Nav 2: Create submenu (child item under parent)", async () => {
    const res = await createNavigationItemAction({
      title: "Sertifikasi Keahlian",
      path: "/layanan-khusus/sertifikasi",
      parentId,
      target: "_self",
      sortOrder: 1,
      isActive: true,
    });
    assert.strictEqual(res.success, true, res.error);
    assert.ok(res.data?.id);
    childId = res.data.id;

    const inDb = await prisma.navigationItem.findUnique({ where: { id: childId } });
    assert.strictEqual(inDb?.parentId, parentId);

    const listRes = await getNavigationItemsAction();
    assert.strictEqual(listRes.success, true);
    assert.ok(listRes.data && listRes.data.length >= 1);
  });

  await runCheck(counter, "Nav 3: Allow 3rd level nesting and reject 4th level nesting", async () => {
    const res = await createNavigationItemAction({
      title: "Level 3 Item",
      path: "/layanan-khusus/sertifikasi/level3",
      parentId: childId,
    });
    assert.strictEqual(res.success, true);
    assert.ok(res.data?.id);

    const resLevel4 = await createNavigationItemAction({
      title: "Level 4 Item",
      path: "/layanan-khusus/sertifikasi/level3/level4",
      parentId: res.data.id,
    });
    assert.strictEqual(resLevel4.success, false);
    assert.ok(resLevel4.error?.includes("3 tingkat") || resLevel4.error?.includes("hierarki"));
  });

  await runCheck(counter, "Nav 4: Reject self-parenting and circular hierarchy", async () => {
    const res = await updateNavigationItemAction({
      id: parentId,
      parentId,
    });
    assert.strictEqual(res.success, false);
    assert.ok(res.error?.includes("sendiri"));

    const res2 = await updateNavigationItemAction({
      id: parentId,
      parentId: childId,
    });
    assert.strictEqual(res2.success, false);
    assert.ok(res2.error?.includes("2 tingkat") || res2.error?.includes("submenu"));
  });

  await runCheck(counter, "Nav 5: Toggle active status and reorder items", async () => {
    const toggleRes = await toggleNavigationActiveAction(childId, false);
    assert.strictEqual(toggleRes.success, true);
    assert.strictEqual(toggleRes.data?.isActive, false);

    const reorderRes = await reorderNavigationItemsAction([
      { id: parentId, sortOrder: 5 },
      { id: childId, sortOrder: 2 },
    ]);
    assert.strictEqual(reorderRes.success, true);

    const parentDb = await prisma.navigationItem.findUnique({ where: { id: parentId } });
    assert.strictEqual(parentDb?.sortOrder, 5);
  });

  await runCheck(counter, "Nav 6: Public navigation includes active items and subItems", async () => {
    // Re-activate child
    await toggleNavigationActiveAction(childId, true);

    const publicNav = await getPublicNavigation();
    assert.ok(publicNav.length > 0);
    const foundParent = publicNav.find((item) => item.label === "Layanan Khusus");
    assert.ok(foundParent, "Parent item harus muncul di public nav");
    assert.ok(foundParent.subItems && foundParent.subItems.length > 0);
    assert.strictEqual(foundParent.subItems[0].label, "Sertifikasi Keahlian");
  });

  await runCheck(counter, "Nav 7: Delete submenu item safely", async () => {
    const delRes = await deleteNavigationItemAction(childId);
    assert.strictEqual(delRes.success, true);

    const checkChild = await prisma.navigationItem.findUnique({ where: { id: childId } });
    assert.strictEqual(checkChild, null);
    const checkParent = await prisma.navigationItem.findUnique({ where: { id: parentId } });
    assert.ok(checkParent, "Parent harus tetap ada setelah anak dihapus");
  });

  await runCheck(counter, "Nav 8: Delete parent cascading deletes submenus without touching other data", async () => {
    // Re-create a child
    const childRes = await createNavigationItemAction({
      title: "Anak Sementara",
      path: "/temp-child",
      parentId,
    });
    assert.strictEqual(childRes.success, true);
    const tempChildId = childRes.data!.id;

    // Delete parent
    const delParentRes = await deleteNavigationItemAction(parentId);
    assert.strictEqual(delParentRes.success, true);

    const checkParent = await prisma.navigationItem.findUnique({ where: { id: parentId } });
    assert.strictEqual(checkParent, null);
    const checkTempChild = await prisma.navigationItem.findUnique({ where: { id: tempChildId } });
    assert.strictEqual(checkTempChild, null);
  });

  await runCheck(counter, "Nav 9: Public navigation returns empty array when DB empty (single source of truth)", async () => {
    // Clean all nav items in test DB
    await prisma.navigationItem.deleteMany({});
    const emptyNav = await getPublicNavigation();
    assert.strictEqual(emptyNav.length, 0, "Navbar publik harus kosong saat tabel NavigationItem kosong");
  });

  await runCheck(counter, "Nav 10: Import default navigation links idempotently from data/landing.ts", async () => {
    const importRes = await importDefaultNavigationAction();
    assert.strictEqual(importRes.success, true, importRes.error);
    assert.ok(importRes.data);
    assert.ok(importRes.data.importedCount > 0, "Harus mengimpor menu bawaan ke database");
    assert.strictEqual(importRes.data.skippedCount, 0);

    const totalInDb = await prisma.navigationItem.count();
    assert.ok(totalInDb >= 30, `Database harus berisi minimal 30 item menu, aktual: ${totalInDb}`);

    const publicNav = await getPublicNavigation();
    assert.ok(publicNav.length > 0);
    assert.strictEqual(publicNav[0].label, navigationLinks[0].label);
  });

  await runCheck(counter, "Nav 11: Re-import default navigation is idempotent (0 duplicates, skipped existing)", async () => {
    const countBefore = await prisma.navigationItem.count();
    const reimportRes = await importDefaultNavigationAction();
    assert.strictEqual(reimportRes.success, true);
    assert.ok(reimportRes.data);
    assert.strictEqual(reimportRes.data.importedCount, 0, "Impor ulang tidak boleh menambah item baru");
    assert.ok(reimportRes.data.skippedCount >= 8, "Harus melaporkan menu yang dilewati");

    const countAfter = await prisma.navigationItem.count();
    assert.strictEqual(countAfter, countBefore, "Jumlah total baris di database tidak boleh bertambah");
  });

  await runCheck(counter, "Nav 12: Preserves admin custom menus and fallback integrity alongside imported menus", async () => {
    const customRes = await createNavigationItemAction({
      title: "Kanal Konsultasi Khusus",
      path: "/kanal-konsultasi-khusus",
      target: "_blank",
      sortOrder: 100,
      isActive: true,
    });
    assert.strictEqual(customRes.success, true);
    const customId = customRes.data!.id;

    const thirdImport = await importDefaultNavigationAction();
    assert.strictEqual(thirdImport.success, true);

    const customInDb = await prisma.navigationItem.findUnique({ where: { id: customId } });
    assert.ok(customInDb, "Menu kustom admin tidak boleh hilang setelah impor ulang");
    assert.strictEqual(customInDb.title, "Kanal Konsultasi Khusus");

    const publicNav = await getPublicNavigation();
    const foundCustom = publicNav.find((item) => item.label === "Kanal Konsultasi Khusus");
    assert.ok(foundCustom, "Menu kustom harus muncul di public nav bersama menu bawaan");

    await prisma.navigationItem.deleteMany({});
  });
}
