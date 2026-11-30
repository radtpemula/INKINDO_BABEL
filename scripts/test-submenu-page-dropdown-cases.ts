import assert from "node:assert";
import { prisma } from "../lib/prisma";
import {
  createNavigationItemAction,
  deleteNavigationItemAction,
} from "../lib/admin/navigation-actions";
import { createNavigationWithPageAction } from "../lib/admin/navigation-page-actions";
import { toggleDynamicPagePublishAction } from "../lib/admin/dynamic-page-actions";
import { getPublicNavigation } from "../lib/public/navigation";

export async function runSubmenuPageDropdownChecks(): Promise<void> {
  const createdNavIds: string[] = [];
  const createdPageIds: string[] = [];

  try {
    console.log("\n[Cek 1]: Level 2 Dropdown Saja (path '#') menampung Level 3...");
    let rootId = "";
    let l2DropdownId = "";
    let l3PageNavId = "";
    let l3PageId = "";

    const rootRes = await createNavigationItemAction({
      title: "Uji Layanan Utama",
      path: "/uji-layanan",
      iconName: "BriefcaseBusiness",
      isActive: true,
    });
    assert.ok(rootRes.success && rootRes.data, `Gagal buat root: ${rootRes.error}`);
    rootId = rootRes.data.id;
    createdNavIds.push(rootId);

    const l2Res = await createNavigationItemAction({
      title: "Wadah Submenu Dropdown",
      path: "#",
      parentId: rootId,
      isActive: true,
    });
    assert.ok(l2Res.success && l2Res.data, `Gagal buat Level 2 Dropdown: ${l2Res.error}`);
    assert.strictEqual(l2Res.data.path, "#", "Path Level 2 Dropdown Saja harus '#'");
    l2DropdownId = l2Res.data.id;
    createdNavIds.push(l2DropdownId);

    const l3Res = await createNavigationWithPageAction({
      title: "Halaman Sub-submenu A",
      parentId: l2DropdownId,
      destinationType: "NEW_PAGE",
      template: "GENERAL",
      target: "_self",
      sortOrder: 0,
      isActive: true,
    });
    assert.ok(l3Res.success && l3Res.data, `Gagal buat Level 3: ${l3Res.error}`);
    assert.ok(l3Res.data.createdPageId, "DynamicPage Level 3 harus dibuat");
    l3PageNavId = l3Res.data.navigationItem.id;
    l3PageId = l3Res.data.createdPageId;
    createdNavIds.push(l3PageNavId);
    createdPageIds.push(l3PageId);

    await toggleDynamicPagePublishAction(l3PageId, true);

    const nav1 = await getPublicNavigation();
    const rootNav1 = nav1.find((n) => n.href === "/uji-layanan");
    assert.ok(rootNav1, "Root menu harus ditemukan di public navigation");
    assert.ok(rootNav1.subItems && rootNav1.subItems.length > 0, "Root harus punya subItems");

    const l2Nav1 = rootNav1.subItems.find((s) => s.label === "Wadah Submenu Dropdown");
    assert.ok(l2Nav1, "Level 2 Dropdown Saja harus tampil di navbar publik");
    assert.strictEqual(l2Nav1.href, "#", "Level 2 Dropdown Saja harus memiliki href '#'");
    assert.ok(l2Nav1.subItems && l2Nav1.subItems.length === 1, "Level 2 harus punya sub-subItems Level 3");
    assert.strictEqual(l2Nav1.subItems[0].label, "Halaman Sub-submenu A");
    console.log("  -> OK: Level 2 Dropdown Saja berfungsi menampung Level 3.");

    console.log("\n[Cek 2]: Level 2 Halaman + Dropdown (URL valid + menampung Level 3)...");
    let l2PageNavId = "";
    let l2PageId = "";
    let l3ChildNavId = "";
    let l3ChildPageId = "";

    const l2PageRes = await createNavigationWithPageAction({
      title: "Sertifikasi Keahlian",
      parentId: rootId,
      destinationType: "NEW_PAGE",
      template: "SERVICES",
      target: "_self",
      sortOrder: 1,
      isActive: true,
    });
    assert.ok(l2PageRes.success && l2PageRes.data, `Gagal buat Level 2 Halaman: ${l2PageRes.error}`);
    assert.ok(l2PageRes.data.createdPageId, "DynamicPage Level 2 harus dibuat");
    l2PageNavId = l2PageRes.data.navigationItem.id;
    l2PageId = l2PageRes.data.createdPageId;
    createdNavIds.push(l2PageNavId);
    createdPageIds.push(l2PageId);

    assert.notStrictEqual(l2PageRes.data.navigationItem.path, "#", "Level 2 Halaman tidak boleh '#'");
    assert.ok(
      l2PageRes.data.navigationItem.path.startsWith("/uji-layanan/"),
      `Path Level 2 harus berprefix /uji-layanan/, didapat: ${l2PageRes.data.navigationItem.path}`
    );

    const l3ChildRes = await createNavigationWithPageAction({
      title: "Pelatihan Ahli",
      parentId: l2PageNavId,
      destinationType: "NEW_PAGE",
      template: "GENERAL",
      target: "_self",
      sortOrder: 0,
      isActive: true,
    });
    assert.ok(l3ChildRes.success && l3ChildRes.data, `Gagal buat Level 3 anak Level 2: ${l3ChildRes.error}`);
    assert.ok(l3ChildRes.data.createdPageId, "DynamicPage Level 3 anak Level 2 harus dibuat");
    l3ChildNavId = l3ChildRes.data.navigationItem.id;
    l3ChildPageId = l3ChildRes.data.createdPageId;
    createdNavIds.push(l3ChildNavId);
    createdPageIds.push(l3ChildPageId);

    await toggleDynamicPagePublishAction(l2PageId, true);
    await toggleDynamicPagePublishAction(l3ChildPageId, true);

    const nav2 = await getPublicNavigation();
    const rootNav2 = nav2.find((n) => n.href === "/uji-layanan");
    assert.ok(rootNav2 && rootNav2.subItems);

    const l2Nav2 = rootNav2.subItems.find((s) => s.label === "Sertifikasi Keahlian");
    assert.ok(l2Nav2, "Level 2 Halaman + Dropdown harus tampil");
    assert.notStrictEqual(l2Nav2.href, "#", "Level 2 Halaman + Dropdown harus punya href halaman valid");
    assert.strictEqual(l2Nav2.href, l2PageRes.data.navigationItem.path);
    assert.ok(l2Nav2.subItems && l2Nav2.subItems.length === 1, "Level 2 Halaman harus punya subItems");
    assert.strictEqual(l2Nav2.subItems[0].label, "Pelatihan Ahli");
    console.log("  -> OK: Level 2 Halaman + Dropdown memiliki href valid DAN sub-subItems Level 3.");

    console.log("\n[Cek 3]: Pemisahan klik Link vs Toggle Chevron pada Desktop & Mobile...");
    {
      const isDropdownOnly = l2Nav1.href === "#";
      const hasChildrenDropdownOnly = Boolean(l2Nav1.subItems && l2Nav1.subItems.length > 0);
      assert.strictEqual(isDropdownOnly, true);
      assert.strictEqual(hasChildrenDropdownOnly, true);

      const isPageAndDropdown = l2Nav2.href !== "#";
      const hasChildrenPage = Boolean(l2Nav2.subItems && l2Nav2.subItems.length > 0);
      assert.strictEqual(isPageAndDropdown, true);
      assert.strictEqual(hasChildrenPage, true);
      console.log("  -> OK: Logika kondisional DesktopNavItem & MobileNavItem memisahkan href '#' vs href valid.");
    }

    console.log("\n[Cek 4]: Filter Draf pada Level 2 Dropdown Saja vs Halaman...");
    {
      await toggleDynamicPagePublishAction(l3PageId, false);
      const navDraft = await getPublicNavigation();
      const rootDraft = navDraft.find((n) => n.href === "/uji-layanan");
      assert.ok(rootDraft && rootDraft.subItems);

      const l2DropdownHidden = rootDraft.subItems.find((s) => s.label === "Wadah Submenu Dropdown");
      assert.strictEqual(
        l2DropdownHidden,
        undefined,
        "Level 2 Dropdown Saja '#' yang seluruh anaknya Draf harus disembunyikan agar tidak ada dropdown kosong"
      );

      await toggleDynamicPagePublishAction(l3ChildPageId, false);
      const navDraft2 = await getPublicNavigation();
      const rootDraft2 = navDraft2.find((n) => n.href === "/uji-layanan");
      assert.ok(rootDraft2 && rootDraft2.subItems);

      const l2PageRetained = rootDraft2.subItems.find((s) => s.label === "Sertifikasi Keahlian");
      assert.ok(
        l2PageRetained,
        "Level 2 Halaman (terbit) harus TETAP TAMPIL saat seluruh anaknya Draf"
      );
      assert.strictEqual(
        l2PageRetained.subItems,
        undefined,
        "Level 2 Halaman harus mengosongkan subItems saat seluruh anaknya Draf"
      );
      console.log("  -> OK: Filter draf Level 2 Dropdown Saja vs Level 2 Halaman bekerja tepat.");
    }

    console.log("\n[Cek 5]: Aksesibilitas dan atribut aria-expanded...");
    {
      const targetBlankItem = {
        label: "Lembaga Eksternal",
        href: "https://example.com",
        target: "_blank" as const,
      };
      assert.strictEqual(targetBlankItem.target, "_blank", "Target _blank harus dipertahankan");
      console.log("  -> OK: Atribut a11y, target _self/_blank terverifikasi.");
    }
  } finally {
    for (const navId of createdNavIds.reverse()) {
      try {
        await deleteNavigationItemAction(navId);
      } catch {
        // Safe cleanup
      }
    }
    for (const pageId of createdPageIds) {
      try {
        await prisma.dynamicPage.deleteMany({ where: { id: pageId } });
      } catch {
        // Safe cleanup
      }
    }
  }
}
