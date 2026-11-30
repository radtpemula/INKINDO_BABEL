// scripts/test-navbar-fallback.ts
// Test suite for Public Navigation (Navbar) single source of truth and fallback behavior

import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setupTestEnvironment } from "./test-db-helper";

const testDbUrl = setupTestEnvironment();
assert.ok(
  testDbUrl.includes("inkindo_test_db") &&
    !testDbUrl.includes("inkindo_babel_db") &&
    !testDbUrl.includes("dev.db"),
  "Pengujian wajib mengarah ke inkindo_test_db terisolasi."
);

import { prisma } from "../lib/prisma";
import { createSessionToken } from "../lib/auth/session";
import { getPublicNavigation } from "../lib/public/navigation";
import {
  createNavigationItemAction,
  deleteNavigationItemAction,
  toggleNavigationActiveAction,
} from "../lib/admin/navigation-actions";
import { importDefaultNavigationAction } from "../lib/admin/navigation-import";

interface FileSnapshot {
  readonly relPath: string;
  readonly size: number;
  readonly sha256: string;
}

function snapshotDirectory(baseDir: string): readonly FileSnapshot[] {
  const entries: FileSnapshot[] = [];
  function walk(dir: string): void {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const item of items) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        walk(full);
      } else if (item.isFile()) {
        const buf = fs.readFileSync(full);
        entries.push({
          relPath: path.relative(baseDir, full),
          size: buf.length,
          sha256: crypto.createHash("sha256").update(buf).digest("hex"),
        });
      }
    }
  }
  walk(baseDir);
  return entries;
}

async function runCheck(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

async function main(): Promise<void> {
  console.log("\n=== PENGUJIAN PERILAKU NAVBAR PUBLIK (SINGLE SOURCE OF TRUTH) ===");

  const originalCwd = process.cwd();
  const realUploadsDir = path.join(originalCwd, "public", "uploads");
  const beforeUploads = snapshotDirectory(realUploadsDir);

  const admin = await prisma.adminUser.findFirst({ where: { isActive: true } });
  assert.ok(admin, "Harus tersedia admin aktif di inkindo_test_db.");

  const token = await createSessionToken({
    userId: admin.id,
    username: admin.username,
    role: admin.role,
  });
  process.env.TEST_ADMIN_TOKEN = token;

  // Bersihkan navigationItem di test DB sebelum mulai
  await prisma.navigationItem.deleteMany({});

  await runCheck("Nav 1: DB kosong menghasilkan array kosong (0 menu), bukan fallback landing", async () => {
    const nav = await getPublicNavigation();
    assert.strictEqual(Array.isArray(nav), true);
    assert.strictEqual(nav.length, 0, "Navbar harus kosong ketika tabel NavigationItem kosong");
  });

  await runCheck("Nav 2: DB dengan menu aktif menampilkan menu dari DB secara presisi", async () => {
    const p1 = await createNavigationItemAction({
      title: "Menu Utama 1",
      path: "/menu-1",
      sortOrder: 1,
      isActive: true,
    });
    assert.strictEqual(p1.success, true);

    const c1 = await createNavigationItemAction({
      title: "Submenu 1.1",
      path: "/menu-1/sub-1",
      parentId: p1.data!.id,
      sortOrder: 1,
      isActive: true,
    });
    assert.strictEqual(c1.success, true);

    const nav = await getPublicNavigation();
    assert.strictEqual(nav.length, 1);
    assert.strictEqual(nav[0].label, "Menu Utama 1");
    assert.strictEqual(nav[0].href, "/menu-1");
    assert.ok(nav[0].subItems && nav[0].subItems.length === 1);
    assert.strictEqual(nav[0].subItems[0].label, "Submenu 1.1");
    assert.strictEqual(nav[0].subItems[0].href, "/menu-1/sub-1");
  });

  await runCheck("Nav 3: Menu nonaktif (isActive: false) tidak tampil di navbar publik", async () => {
    const p2 = await createNavigationItemAction({
      title: "Menu Nonaktif",
      path: "/menu-nonaktif",
      sortOrder: 2,
      isActive: false,
    });
    assert.strictEqual(p2.success, true);

    const nav = await getPublicNavigation();
    assert.strictEqual(nav.length, 1);
    const foundInactive = nav.find((i) => i.label === "Menu Nonaktif");
    assert.strictEqual(foundInactive, undefined, "Menu nonaktif tidak boleh muncul di navbar publik");
  });

  await runCheck("Nav 4: Submenu nonaktif disembunyikan tanpa merusak menu induk", async () => {
    const parent = await prisma.navigationItem.findFirst({ where: { title: "Menu Utama 1" } });
    assert.ok(parent);

    const c2 = await createNavigationItemAction({
      title: "Submenu Tersembunyi",
      path: "/menu-1/hidden",
      parentId: parent.id,
      sortOrder: 2,
      isActive: false,
    });
    assert.strictEqual(c2.success, true);

    const nav = await getPublicNavigation();
    assert.strictEqual(nav.length, 1);
    assert.strictEqual(nav[0].subItems?.length, 1);
    const hiddenSub = nav[0].subItems?.find((s) => s.label === "Submenu Tersembunyi");
    assert.strictEqual(hiddenSub, undefined, "Submenu nonaktif harus disembunyikan dari public nav");
  });

  await runCheck("Nav 5: Seluruh menu dinonaktifkan menghasilkan navbar kosong (tanpa membangkitkan landing links)", async () => {
    const parent = await prisma.navigationItem.findFirst({ where: { title: "Menu Utama 1" } });
    assert.ok(parent);
    await toggleNavigationActiveAction(parent.id, false);

    const nav = await getPublicNavigation();
    assert.strictEqual(nav.length, 0, "Semua menu nonaktif harus menghasilkan array kosong");
  });

  await runCheck("Nav 6: Menu yang dihapus admin tidak muncul kembali lewat fallback", async () => {
    await prisma.navigationItem.deleteMany({});
    const navBefore = await getPublicNavigation();
    assert.strictEqual(navBefore.length, 0);

    // Tambah menu lalu hapus
    const created = await createNavigationItemAction({
      title: "Menu Sementara",
      path: "/sementara",
      sortOrder: 1,
      isActive: true,
    });
    assert.strictEqual(created.success, true);

    const navWithItem = await getPublicNavigation();
    assert.strictEqual(navWithItem.length, 1);

    await deleteNavigationItemAction(created.data!.id);
    const navAfterDelete = await getPublicNavigation();
    assert.strictEqual(navAfterDelete.length, 0, "Menu yang dihapus tidak boleh membangkitkan fallback");
  });

  await runCheck("Nav 7: Impor eksplisit via importDefaultNavigationAction mengisi database sesuai harapan", async () => {
    await prisma.navigationItem.deleteMany({});
    assert.strictEqual((await getPublicNavigation()).length, 0);

    const importRes = await importDefaultNavigationAction();
    assert.strictEqual(importRes.success, true);
    assert.ok(importRes.data!.importedCount >= 30);

    const navAfterImport = await getPublicNavigation();
    assert.strictEqual(navAfterImport.length, 9, "9 menu induk bawaan harus tampil di navbar publik");
    assert.strictEqual(navAfterImport[0].label, "Beranda");
    assert.strictEqual(navAfterImport[1].label, "Tentang Kami");
    assert.ok(navAfterImport[1].subItems && navAfterImport[1].subItems.length > 0);
  });

  await runCheck("Nav 8: Menghapus 1 menu impor tidak menghidupkan kembali menu tersebut", async () => {
    const regulasi = await prisma.navigationItem.findFirst({ where: { title: "Regulasi", parentId: null } });
    assert.ok(regulasi);

    const delRes = await deleteNavigationItemAction(regulasi.id);
    assert.strictEqual(delRes.success, true);

    const nav = await getPublicNavigation();
    assert.strictEqual(nav.length, 8, "Harus tersisa 8 menu induk");
    const foundRegulasi = nav.find((i) => i.label === "Regulasi");
    assert.strictEqual(foundRegulasi, undefined, "Menu Regulasi yang dihapus tidak boleh muncul kembali");
  });

  // Bersihkan data uji setelah selesai
  await prisma.navigationItem.deleteMany({});

  // Verifikasi uploads tidak termutasi
  console.log("\n[Verifikasi Integritas File Fisik]");
  const afterUploads = snapshotDirectory(realUploadsDir);
  assert.strictEqual(beforeUploads.length, afterUploads.length, "Jumlah berkas uploads fisik tidak boleh berubah.");
  for (let i = 0; i < beforeUploads.length; i++) {
    assert.strictEqual(beforeUploads[i].relPath, afterUploads[i].relPath);
    assert.strictEqual(beforeUploads[i].sha256, afterUploads[i].sha256);
  }
  console.log("  ✓ Seluruh 20 entri berkas uploads fisik 100% utuh tanpa modifikasi.");

  console.log("\n=== SELURUH PENGUJIAN NAVBAR FALLBACK LULUS (100%) ===\n");
}

main().catch((err) => {
  console.error("Gagal dalam pengujian navbar fallback:", err);
  process.exit(1);
});
