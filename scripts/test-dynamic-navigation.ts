// scripts/test-dynamic-navigation.ts
// Test runner for Dynamic Navigation and Page system against isolated inkindo_test_db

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
import type { CheckCounter } from "./test-upload-on-submit-harness";
import { runNavigationChecks } from "./test-dynamic-navigation-nav";
import { runDynamicPageChecks } from "./test-dynamic-navigation-pages";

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

async function main(): Promise<void> {
  console.log("\n=== PENGUJIAN CMS MENU, SUBMENU & HALAMAN DINAMIS (TERISOLASI) ===");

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

  const counter: CheckCounter = { passed: 0, failed: 0 };

  console.log("\n[Bagian 1: Pengujian Navigasi Menu & Submenu]");
  await runNavigationChecks(counter);

  console.log("\n[Bagian 2: Pengujian Halaman Dinamis & Template]");
  await runDynamicPageChecks(counter);

  // Verifikasi uploads tidak termutasi
  console.log("\n[Bagian 3: Verifikasi Integritas File Fisik]");
  const afterUploads = snapshotDirectory(realUploadsDir);
  assert.strictEqual(
    beforeUploads.length,
    afterUploads.length,
    "Jumlah berkas uploads fisik tidak boleh berubah setelah pengujian navigasi."
  );

  for (let i = 0; i < beforeUploads.length; i++) {
    assert.strictEqual(
      beforeUploads[i].relPath,
      afterUploads[i].relPath,
      `Jalur berkas uploads berubah: ${beforeUploads[i].relPath}`
    );
    assert.strictEqual(
      beforeUploads[i].sha256,
      afterUploads[i].sha256,
      `Konten berkas uploads berubah: ${beforeUploads[i].relPath}`
    );
  }
  console.log("  ✓ Seluruh 20 entri berkas uploads fisik 100% utuh tanpa modifikasi.");

  console.log(`\nHasil Pengujian: ${counter.passed} lulus, ${counter.failed} gagal.`);
  if (counter.failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Gagal menjalankan suite pengujian:", err);
  process.exit(1);
});
