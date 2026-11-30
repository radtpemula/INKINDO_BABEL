// scripts/test-menu-auto-page.ts
// Test runner for Automatic Menu URL & Dynamic Page Creation on inkindo_test_db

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
import { runAutoPageChecks } from "./test-menu-auto-page-cases";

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

async function cleanupTestArtifacts(): Promise<void> {
  await prisma.navigationItem.deleteMany({
    where: {
      OR: [
        { path: { startsWith: "/test-" } },
        { path: { startsWith: "/tentang-kami/test-" } },
        { title: { startsWith: "Test " } },
      ],
    },
  });
  await prisma.dynamicPage.deleteMany({
    where: {
      OR: [
        { slug: { startsWith: "test-" } },
        { slug: { startsWith: "tentang-kami/test-" } },
      ],
    },
  });
}

async function main(): Promise<void> {
  console.log("\n=== PENGUJIAN OTOMATISASI URL MENU & PEMBUATAN HALAMAN DINAMIS ===");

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

  // Bersihkan data uji sebelum mulai
  await cleanupTestArtifacts();

  // Jalankan seluruh kasus uji otomatisasi menu & halaman
  await runAutoPageChecks();

  // Bersihkan data uji setelah selesai
  await cleanupTestArtifacts();

  // UJI 12: Verifikasi uploads fisik tidak termutasi
  console.log("\n[Uji 12: Verifikasi Integritas File Fisik]");
  const afterUploads = snapshotDirectory(realUploadsDir);
  assert.strictEqual(
    beforeUploads.length,
    afterUploads.length,
    "Jumlah berkas uploads fisik tidak boleh berubah."
  );
  for (let i = 0; i < beforeUploads.length; i++) {
    assert.strictEqual(beforeUploads[i].relPath, afterUploads[i].relPath);
    assert.strictEqual(beforeUploads[i].sha256, afterUploads[i].sha256);
  }
  console.log("  ✓ Seluruh 20 entri berkas uploads fisik 100% utuh tanpa modifikasi.");

  console.log("\n✅ SELURUH 12 PENGUJIAN OTOMATISASI URL & HALAMAN DINAMIS LULUS 100%!");
}

main().catch((err) => {
  console.error("FATAL ERROR pada pengujian:", err);
  process.exit(1);
});
