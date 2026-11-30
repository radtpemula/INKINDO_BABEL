// scripts/test-menu-page-integration.ts
// Test runner for Menu & Dynamic Page UI/UX Integration on inkindo_test_db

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
import { runIntegrationCases } from "./test-menu-page-integration-cases";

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
        { path: { startsWith: "/layanan/test-" } },
        { path: { startsWith: "/layanan/shared-" } },
        { path: { startsWith: "/informasi/ref-" } },
        { title: { startsWith: "Test " } },
        { title: { startsWith: "Menu Shared " } },
        { title: { startsWith: "Menu Ref " } },
        { title: "Struktur Organisasi Bawaan" },
      ],
    },
  });
  await prisma.dynamicPage.deleteMany({
    where: {
      OR: [
        { slug: { startsWith: "layanan/test-" } },
        { slug: { startsWith: "layanan/shared-" } },
        { slug: { startsWith: "informasi/ref-" } },
        { title: { startsWith: "Test " } },
      ],
    },
  });
}

async function main(): Promise<void> {
  console.log("\n=== PENGUJIAN INTEGRASI UI/UX MENU & HALAMAN DINAMIS ===");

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

  try {
    await cleanupTestArtifacts();
    await runIntegrationCases();
    await cleanupTestArtifacts();

    const afterUploads = snapshotDirectory(realUploadsDir);
    assert.strictEqual(
      afterUploads.length,
      beforeUploads.length,
      "Jumlah file fisik di public/uploads tidak boleh berubah."
    );
    for (let i = 0; i < beforeUploads.length; i++) {
      const b = beforeUploads[i];
      const a = afterUploads[i];
      assert.ok(b && a);
      assert.strictEqual(a.relPath, b.relPath);
      assert.strictEqual(a.size, b.size);
      assert.strictEqual(a.sha256, b.sha256);
    }
    console.log("\n[Integritas Berkas]: public/uploads 100% utuh tanpa modifikasi.");
    console.log("\n=== SELURUH PENGUJIAN INTEGRASI MENU & HALAMAN DINAMIS LOLOS 100% ===");
  } finally {
    delete process.env.TEST_ADMIN_TOKEN;
    await cleanupTestArtifacts();
  }
}

main().catch((err) => {
  console.error("\n❌ Pengujian gagal:", err);
  process.exit(1);
});
