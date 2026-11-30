import assert from "node:assert";
import { prisma } from "../lib/prisma";
import { generateAutoSlug } from "../lib/admin/navigation-slug-helper";
import {
  createNavigationItemAction,
  updateNavigationItemAction,
  deleteNavigationItemAction,
  getNavigationItemsAction,
} from "../lib/admin/navigation-actions";
import { createNavigationWithPageAction } from "../lib/admin/navigation-page-actions";
import { getPublicNavigation } from "../lib/public/navigation";

export async function runHierarchyAndIconChecks(): Promise<void> {
  console.log("\n[Cek 1]: generateAutoSlug mendukung hierarki 3 tingkat dan parent bertingkat...");
  {
    const s1 = generateAutoSlug("Sertifikasi", { title: "Layanan", path: "/test-layanan" });
    assert.strictEqual(s1, "test-layanan/sertifikasi", "Level 2 harus menghasilkan /test-layanan/sertifikasi");

    const s2 = generateAutoSlug("Keahlian Khusus", {
      title: "Sertifikasi",
      path: "/test-layanan/sertifikasi",
      parentId: "parent-id",
    });
    assert.strictEqual(s2, "test-layanan/sertifikasi/keahlian-khusus", "Level 3 harus mempertahankan path parent 2 segmen");

    const s3 = generateAutoSlug("Keahlian Khusus", {
      title: "Sertifikasi",
      path: "#",
      parentId: "parent-id",
      parent: { title: "Layanan", path: "/test-layanan" },
    });
    assert.strictEqual(s3, "test-layanan/sertifikasi/keahlian-khusus", "Level 3 di bawah dropdown # harus menggabungkan root kakek dan judul parent");

    const s4 = generateAutoSlug("Sertifikasi", { title: "Layanan", path: "#" });
    assert.strictEqual(s4, "layanan/sertifikasi", "Level 2 di bawah root # harus menggunakan slug judul root");
    console.log("  -> OK: generateAutoSlug 3-tingkat berhasil diuji.");
  }

  console.log("\n[Cek 2]: Validasi ikon Menu Utama (Level 1) dan larangan ikon pada Level 2 & 3...");
  let root1Id = "";
  {
    const resValid = await createNavigationItemAction({
      title: "Test Menu Utama 1",
      path: "/test-menu-1",
      iconName: "Building2",
      isActive: true,
    });
    assert.ok(resValid.success, `Gagal membuat Level 1: ${resValid.error}`);
    assert.strictEqual(resValid.data?.iconName, "Building2");
    root1Id = resValid.data!.id;

    const resAlias = await createNavigationItemAction({
      title: "Test Menu Utama 2",
      path: "/test-menu-2",
      iconName: "Home",
      isActive: true,
    });
    assert.ok(resAlias.success, `Gagal membuat Level 1 dengan alias: ${resAlias.error}`);
    assert.strictEqual(resAlias.data?.iconName, "House", "Alias Home harus dinormalisasi menjadi House");
    await deleteNavigationItemAction(resAlias.data!.id);

    const resInvalid = await createNavigationItemAction({
      title: "Test Menu Utama Invalid",
      path: "/test-menu-invalid",
      iconName: "InvalidIconXYZ",
      isActive: true,
    });
    assert.strictEqual(resInvalid.success, false, "Nama ikon ilegal harus ditolak server");

    const resLevel2WithIcon = await createNavigationItemAction({
      title: "Test Submenu With Icon",
      path: "/test-menu-1/sub-1",
      parentId: root1Id,
      iconName: "Users",
      isActive: true,
    });
    assert.ok(resLevel2WithIcon.success, `Gagal membuat Level 2: ${resLevel2WithIcon.error}`);
    assert.strictEqual(resLevel2WithIcon.data?.iconName, null, "Ikon pada Level 2 harus dipaksa menjadi null");
    await deleteNavigationItemAction(resLevel2WithIcon.data!.id);
    console.log("  -> OK: Aturan ikon Level 1 dan pembatasan Level 2 terverifikasi.");
  }

  console.log("\n[Cek 3]: Pembuatan pohon navigasi 3 tingkat penuh (Level 1 -> Level 2 -> Level 3)...");
  let level2Id = "";
  let level3Id = "";
  {
    const resLevel2 = await createNavigationItemAction({
      title: "Test Submenu Level 2",
      path: "/test-menu-1/level-2",
      parentId: root1Id,
      isActive: true,
    });
    assert.ok(resLevel2.success, `Gagal membuat Level 2: ${resLevel2.error}`);
    level2Id = resLevel2.data!.id;

    const resLevel3 = await createNavigationItemAction({
      title: "Test Sub-submenu Level 3",
      path: "/test-menu-1/level-2/level-3",
      parentId: level2Id,
      isActive: true,
    });
    assert.ok(resLevel3.success, `Gagal membuat Level 3: ${resLevel3.error}`);
    level3Id = resLevel3.data!.id;

    const tree = await getNavigationItemsAction();
    assert.ok(tree.success && tree.data);
    const foundRoot = tree.data.find((item) => item.id === root1Id);
    assert.ok(foundRoot, "Level 1 harus ditemukan di pohon navigasi");
    assert.strictEqual(foundRoot.children.length, 1);
    const foundLevel2 = foundRoot.children[0];
    assert.strictEqual(foundLevel2.id, level2Id);
    assert.strictEqual(foundLevel2.children.length, 1);
    const foundLevel3 = foundLevel2.children[0];
    assert.strictEqual(foundLevel3.id, level3Id);
    assert.strictEqual(foundLevel3.children.length, 0);
    console.log("  -> OK: Pohon 3 tingkat berhasil dimuat dan diformat secara berjenjang.");
  }

  console.log("\n[Cek 4]: Penolakan hierarki Level 4 di server...");
  {
    const resLevel4 = await createNavigationItemAction({
      title: "Test Level 4 Ilegal",
      path: "/test-menu-1/level-2/level-3/level-4",
      parentId: level3Id,
      isActive: true,
    });
    assert.strictEqual(resLevel4.success, false, "Level 4 harus ditolak");
    assert.ok(resLevel4.error?.includes("Maksimal 3 tingkat navigasi"), "Pesan galat harus menyatakan maksimal 3 tingkat");

    const resPageLevel4 = await createNavigationWithPageAction({
      title: "Test Page Level 4",
      parentId: level3Id,
      destinationType: "NEW_PAGE",
      template: "GENERAL",
    });
    assert.strictEqual(resPageLevel4.success, false, "createNavigationWithPageAction untuk Level 4 harus ditolak");
    console.log("  -> OK: Level 4 dicegah secara ketat di seluruh server actions.");
  }

  console.log("\n[Cek 5]: Pencegahan siklus parent dan batasan kedalaman pemindahan menu...");
  {
    const resCycle = await updateNavigationItemAction({
      id: root1Id,
      title: "Test Menu Utama 1 Modified",
      path: "/test-menu-1",
      parentId: level2Id,
    });
    assert.strictEqual(resCycle.success, false, "Menu induk tidak boleh dipindahkan ke anaknya sendiri");

    const resCycleGrandchild = await updateNavigationItemAction({
      id: root1Id,
      title: "Test Menu Utama 1 Modified",
      path: "/test-menu-1",
      parentId: level3Id,
    });
    assert.strictEqual(resCycleGrandchild.success, false, "Menu induk tidak boleh dipindahkan ke cucunya sendiri");
    console.log("  -> OK: Siklus parent dan pelanggaran kedalaman berhasil dicegah.");
  }

  console.log("\n[Cek 6]: Dukungan Level 2 Dropdown-Only (#) untuk menampung Level 3...");
  let dropdownLevel2Id = "";
  {
    const resDropdown = await createNavigationItemAction({
      title: "Test Dropdown Level 2",
      path: "#",
      parentId: root1Id,
      isActive: true,
    });
    assert.ok(resDropdown.success, `Level 2 dropdown harus diizinkan: ${resDropdown.error}`);
    dropdownLevel2Id = resDropdown.data!.id;

    const resDropdownChild = await createNavigationItemAction({
      title: "Test Anak Dropdown Level 3",
      path: "/test-menu-1/dropdown/anak",
      parentId: dropdownLevel2Id,
      isActive: true,
    });
    assert.ok(resDropdownChild.success, `Level 3 di bawah dropdown Level 2 harus sukses: ${resDropdownChild.error}`);

    const resDropdownLevel3 = await createNavigationItemAction({
      title: "Test Level 3 Dropdown Ilegal",
      path: "#",
      parentId: dropdownLevel2Id,
      isActive: true,
    });
    assert.strictEqual(resDropdownLevel3.success, false, "Level 3 tidak boleh dijadikan dropdown (#)");
    console.log("  -> OK: Level 2 Dropdown-only berfungsi dan Level 3 dropdown dicegah.");
  }

  console.log("\n[Cek 7]: Pemetaan navbar publik 3 tingkat dan filter halaman draf...");
  let draftPageId = "";
  let draftNavId = "";
  const draftSlug = "test-menu-1/level-2/test-draft-page";
  {
    const resPage = await createNavigationWithPageAction({
      title: "Test Draft Page",
      parentId: level2Id,
      destinationType: "NEW_PAGE",
      template: "ARTICLE",
    });
    assert.ok(resPage.success && resPage.data);
    draftPageId = resPage.data.createdPageId!;
    draftNavId = resPage.data.navigationItem.id;
    assert.ok(draftNavId);

    const publicNavBefore = await getPublicNavigation();
    const pubRoot = publicNavBefore.find((item) => item.label === "Test Menu Utama 1");
    assert.ok(pubRoot, "Level 1 harus tampil di navbar publik");
    assert.strictEqual(pubRoot.iconName, "Building2", "Ikon Level 1 harus terpetakan");

    const pubL2 = pubRoot.subItems?.find((sub) => sub.label === "Test Submenu Level 2");
    assert.ok(pubL2, "Level 2 harus tampil di navbar publik");
    const pubDraftL3 = pubL2.subItems?.find((sub3) => sub3.label === "Test Draft Page");
    assert.strictEqual(pubDraftL3, undefined, "Level 3 draf harus terfilter dari navbar publik");

    await prisma.dynamicPage.update({
      where: { id: draftPageId },
      data: { isPublished: true, publishedAt: new Date() },
    });

    const publicNavAfter = await getPublicNavigation();
    const pubRootAfter = publicNavAfter.find((item) => item.label === "Test Menu Utama 1");
    const pubL2After = pubRootAfter?.subItems?.find((sub) => sub.label === "Test Submenu Level 2");
    const pubL3Published = pubL2After?.subItems?.find((sub3) => sub3.label === "Test Draft Page");
    assert.ok(pubL3Published, "Level 3 terbit harus tampil di navbar publik");
    assert.strictEqual(pubL3Published.href, `/${draftSlug}`);
    console.log("  -> OK: Navbar publik 3 tingkat dan filter draf bekerja sempurna.");
  }

  console.log("\n[Cek 8]: Cascade delete hierarki 3 tingkat tanpa merusak DynamicPage lain...");
  {
    const delRes = await deleteNavigationItemAction(level2Id, { deletePage: false });
    assert.ok(delRes.success, "Hapus Level 2 harus sukses");

    const l3Check = await prisma.navigationItem.findUnique({ where: { id: level3Id } });
    assert.strictEqual(l3Check, null, "Level 3 harus otomatis terhapus dari navigasi via cascade DB");

    const draftPageCheck = await prisma.dynamicPage.findUnique({ where: { id: draftPageId } });
    assert.ok(draftPageCheck, "DynamicPage tidak boleh terhapus bila deletePage: false");

    await deleteNavigationItemAction(root1Id);
    await prisma.dynamicPage.deleteMany({ where: { id: draftPageId } });
    console.log("  -> OK: Cascade delete 3 tingkat terverifikasi aman.");
  }
}
