// scripts/test-navigation-hierarchy-and-icons.ts
// Test runner for Menu Icons & 3-Level Hierarchy on isolated inkindo_test_db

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
import { runHierarchyAndIconChecks } from "./test-navigation-hierarchy-cases";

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
        { path: { startsWith: "/test-menu-" } },
        { title: { startsWith: "Test " } },
      ],
    },
  });
  await prisma.dynamicPage.deleteMany({
    where: {
      OR: [
        { slug: { startsWith: "test-menu-" } },
        { title: { startsWith: "Test " } },
      ],
    },
  });
}

async function main(): Promise<void> {
  console.log("\n=== PENGUJIAN IKON MENU UTAMA & HIERARKI 3 TINGKAT NAVIGASI ===");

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
    await runHierarchyAndIconChecks();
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
      assert.strictEqual(a.relPath, b.relPath);
      assert.strictEqual(a.size, b.size);
      assert.strictEqual(a.sha256, b.sha256);
    }
    console.log("  -> OK: Integritas public/uploads 100% terjaga (0 file termutasi).");
    console.log("\n=== SEMUA CEK IKON & HIERARKI 3 TINGKAT LULUS DENGAN SUKSES! ===\n");
  } finally {
    delete process.env.TEST_ADMIN_TOKEN;
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Test failed with error:", err);
  process.exit(1);
});
