import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setupTestEnvironment } from "./test-db-helper";

setupTestEnvironment();

function snapshotFiles(rootDir: string): ReadonlyMap<string, string> {
  const result = new Map<string, string>();
  if (!fs.existsSync(rootDir)) return result;
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else {
        const rel = path.relative(rootDir, fullPath);
        const hash = crypto.createHash("sha256").update(fs.readFileSync(fullPath)).digest("hex");
        result.set(rel, hash);
      }
    }
  };
  walk(rootDir);
  return result;
}

async function main() {
  const { prisma } = await import("../lib/prisma");
  const { createSessionToken } = await import("../lib/auth/session");
  const { resetUploadRateLimits } = await import("../lib/security/rate-limit");
  const { runPhase3Checks } = await import("./test-tiptap-phase3-cases");

  const originalCwd = process.cwd();
  const realUploadsDir = path.join(originalCwd, "public", "uploads");
  const preSnapshot = snapshotFiles(realUploadsDir);

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "inkindo-phase3-"));
  const createdNewsIds: string[] = [];
  const createdPageIds: string[] = [];

  try {
    const admin = await prisma.adminUser.findFirst({ where: { isActive: true } });
    assert.ok(admin, "Admin aktif harus ada di inkindo_test_db");

    const token = await createSessionToken({
      userId: admin.id,
      username: admin.username,
      role: admin.role,
    });
    process.env.TEST_ADMIN_TOKEN = token;
    resetUploadRateLimits();
    process.chdir(tempRoot);

    console.log("\n=== TIPTAP ADVANCED TAHAP 3: PENGUJIAN TERISOLASI ===");
    const passed = await runPhase3Checks({ tempRoot, token, createdNewsIds, createdPageIds });
    console.log(`\nRingkasan Tahap 3: ${passed} lulus, 0 gagal.`);
  } finally {
    process.chdir(originalCwd);
    delete process.env.TEST_ADMIN_TOKEN;

    for (const id of createdNewsIds) {
      await prisma.newsArticle.deleteMany({ where: { id } }).catch(() => undefined);
    }
    for (const id of createdPageIds) {
      await prisma.dynamicPage.deleteMany({ where: { id } }).catch(() => undefined);
    }
    fs.rmSync(tempRoot, { recursive: true, force: true });
    await prisma.$disconnect();
  }

  const postSnapshot = snapshotFiles(realUploadsDir);
  assert.equal(postSnapshot.size, preSnapshot.size, "Jumlah berkas public/uploads tidak boleh berubah");
  for (const [rel, hash] of preSnapshot.entries()) {
    assert.equal(postSnapshot.get(rel), hash, `Berkas ${rel} harus tetap utuh`);
  }
  console.log(`  ✓ 8. Seluruh ${postSnapshot.size} berkas public/uploads pengguna tetap 100% utuh.\n`);
}

main().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
