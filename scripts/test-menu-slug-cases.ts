import assert from "node:assert";
import { prisma } from "../lib/prisma";
import { generateAutoSlug } from "../lib/admin/navigation-slug-helper";
import { createNavigationWithPageAction } from "../lib/admin/navigation-page-actions";
import { deleteNavigationItemAction } from "../lib/admin/navigation-actions";
import { getPublicNavigation } from "../lib/public/navigation";

export async function runSlugAndDraftChecks(): Promise<void> {
  console.log("\n[Cek 1]: Verifikasi generateAutoSlug mengekstrak root section dan membersihkan nested subpaths...");
  {
    const s1 = generateAutoSlug("Struktur Organisasi", { title: "Tentang Kami", path: "/tentang-kami/profil" });
    assert.strictEqual(s1, "tentang-kami/struktur-organisasi", "Harus menghasilkan /tentang-kami/struktur-organisasi");

    const s2 = generateAutoSlug("Peraturan Baru", { title: "Regulasi", path: "/regulasi/inkindo" });
    assert.strictEqual(s2, "regulasi/peraturan-baru", "Harus menghasilkan /regulasi/peraturan-baru");

    const s3 = generateAutoSlug("Layanan Konsultasi", null);
    assert.strictEqual(s3, "layanan-konsultasi", "Menu mandiri harus slugify judul langsung");

    const s4 = generateAutoSlug("Sub Item Baru", { title: "Menu Induk", path: "#" });
    assert.strictEqual(s4, "menu-induk/sub-item-baru", "Parent dengan path # harus slugify judul parent sebagai section root");
    console.log("  -> OK: generateAutoSlug mengekstrak section root secara benar.");
  }

  console.log("\n[Cek 2]: Pembuatan menu + halaman baru dengan slug otomatis di bawah parent...");
  let parentId = "";
  let childMenuId = "";
  let pageId = "";
  const testSlug = "tentang-kami/test-struktur-organisasi";
  {
    let parent = await prisma.navigationItem.findFirst({
      where: { title: "Tentang Kami", parentId: null },
    });
    if (!parent) {
      parent = await prisma.navigationItem.create({
        data: {
          title: "Tentang Kami",
          path: "/tentang-kami/profil",
          sortOrder: 1,
          isActive: true,
        },
      });
    }
    parentId = parent.id;

    const res = await createNavigationWithPageAction({
      title: "Test Struktur Organisasi",
      parentId: parent.id,
      destinationType: "NEW_PAGE",
      template: "ORGANIZATION",
      isActive: true,
    });

    assert.ok(res.success, `Gagal membuat menu: ${res.error}`);
    assert.ok(res.data, "Response data harus tersedia");
    assert.strictEqual(res.data.navigationItem.path, `/${testSlug}`);
    assert.strictEqual(res.data.createdPageSlug, testSlug);

    childMenuId = res.data.navigationItem.id;
    pageId = res.data.createdPageId ?? "";

    const pageInDb = await prisma.dynamicPage.findUnique({ where: { slug: testSlug } });
    assert.ok(pageInDb, "DynamicPage harus tersimpan di basis data");
    assert.strictEqual(pageInDb.isPublished, false, "Halaman baru wajib berstatus Draf (isPublished: false)");
    console.log("  -> OK: Menu dibuat dengan path /tentang-kami/test-struktur-organisasi dan DynamicPage draf.");
  }

  console.log("\n[Cek 3]: Filter navbar publik menyembunyikan tautan menu draf...");
  {
    const navItems = await getPublicNavigation();
    const parentNav = navItems.find((n) => n.label === "Tentang Kami");
    assert.ok(parentNav, "Menu Tentang Kami harus tetap tampil di navbar publik");

    const draftSub = parentNav.subItems?.find((s) => s.href === `/${testSlug}`);
    assert.strictEqual(draftSub, undefined, "Submenu draf TIDAK boleh tampil di navbar publik sebelum terbit");

    const profilSub = parentNav.subItems?.find((s) => s.href === "/tentang-kami/profil");
    if (profilSub) {
      assert.strictEqual(profilSub.label, "Profil INKINDO");
    }
    console.log("  -> OK: Menu publik aman dari 404; submenu draf terfilter sementara menu statis utuh.");
  }

  console.log("\n[Cek 4]: Hapus menu tidak menghapus DynamicPage...");
  {
    const delRes = await deleteNavigationItemAction(childMenuId);
    assert.ok(delRes.success, "Hapus menu harus sukses");

    const pageStillThere = await prisma.dynamicPage.findUnique({ where: { slug: testSlug } });
    assert.ok(pageStillThere, "DynamicPage TIDAK boleh terhapus saat menu dihapus");
    console.log("  -> OK: DynamicPage tetap utuh setelah menu dihapus.");
  }

  console.log("\n[Cek 5]: Penanganan duplikat aman saat membuat ulang menu dengan slug sama (reconnect)...");
  {
    const resReconnect = await createNavigationWithPageAction({
      title: "Test Struktur Organisasi",
      parentId: parentId,
      destinationType: "NEW_PAGE",
      template: "ORGANIZATION",
      isActive: true,
    });

    assert.ok(resReconnect.success, `Pembuatan ulang menu harus sukses: ${resReconnect.error}`);
    assert.ok(resReconnect.data, "Response data harus ada");
    assert.strictEqual(resReconnect.data.createdPageId, pageId, "Harus menghubungkan ke halaman yang sudah ada");
    assert.strictEqual(resReconnect.data.destinationType, "EXISTING_PAGE");

    childMenuId = resReconnect.data.navigationItem.id;

    const countPages = await prisma.dynamicPage.count({ where: { slug: testSlug } });
    assert.strictEqual(countPages, 1, "DynamicPage tidak boleh terduplikasi (tetap 1 rekor)");
    console.log("  -> OK: Menu berhasil dibuat ulang dan otomatis dihubungkan ke halaman yang sudah ada tanpa error.");
  }

  console.log("\n[Cek 6]: Publikasi halaman memunculkan menu di navbar publik...");
  {
    await prisma.dynamicPage.update({
      where: { slug: testSlug },
      data: { isPublished: true, publishedAt: new Date() },
    });

    const navItems = await getPublicNavigation();
    const parentNav = navItems.find((n) => n.label === "Tentang Kami");
    assert.ok(parentNav, "Menu Tentang Kami harus ada");

    const publishedSub = parentNav.subItems?.find((s) => s.href === `/${testSlug}`);
    assert.ok(publishedSub, "Submenu yang sudah terbit HARUS tampil di navbar publik");
    assert.strictEqual(publishedSub.label, "Test Struktur Organisasi");
    console.log("  -> OK: Submenu muncul di navbar publik setelah halaman diterbitkan.");
  }

  console.log("\n[Cek 7]: Proteksi collision rute statis & menu aktif kembar...");
  {
    const resDupNav = await createNavigationWithPageAction({
      title: "Test Struktur Organisasi",
      parentId: parentId,
      destinationType: "NEW_PAGE",
      isActive: true,
    });
    assert.strictEqual(resDupNav.success, false, "Menu dengan path sama yang sedang aktif harus ditolak");
    assert.ok(resDupNav.error?.includes("sudah digunakan oleh menu"), "Pesan error harus informatif");

    const resStatic = await createNavigationWithPageAction({
      title: "Profil",
      parentId: parentId,
      destinationType: "NEW_PAGE",
      isActive: true,
    });
    assert.strictEqual(resStatic.success, false, "Menu dengan rute statis fisik harus ditolak");
    console.log("  -> OK: Collision validation menolak duplikasi menu aktif dan benturan rute fisik.");
  }

  console.log("\n[Cek 8]: Dropdown parent dengan path # yang semua anaknya draf disembunyikan rapi...");
  {
    const dropParent = await prisma.navigationItem.create({
      data: {
        title: "Test Dropdown Induk",
        path: "#",
        sortOrder: 99,
        isActive: true,
      },
    });

    const draftChild = await createNavigationWithPageAction({
      title: "Test Anak Draf",
      parentId: dropParent.id,
      destinationType: "NEW_PAGE",
      template: "GENERAL",
      isActive: true,
    });
    assert.ok(draftChild.success);

    const nav1 = await getPublicNavigation();
    const dropNav1 = nav1.find((n) => n.label === "Test Dropdown Induk");
    assert.strictEqual(dropNav1, undefined, "Dropdown kosong dengan anak draf harus disembunyikan");

    if (draftChild.data?.createdPageSlug) {
      await prisma.dynamicPage.update({
        where: { slug: draftChild.data.createdPageSlug },
        data: { isPublished: true, publishedAt: new Date() },
      });
    }

    const nav2 = await getPublicNavigation();
    const dropNav2 = nav2.find((n) => n.label === "Test Dropdown Induk");
    assert.ok(dropNav2, "Dropdown harus muncul setelah anaknya terbit");
    assert.strictEqual(dropNav2.subItems?.length, 1);
    console.log("  -> OK: Dropdown-only parent dinamis menyembunyikan dropdown kosong dan muncul saat anak terbit.");
  }
}
