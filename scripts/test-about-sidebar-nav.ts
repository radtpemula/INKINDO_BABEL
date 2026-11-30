// scripts/test-about-sidebar-nav.ts
// Test runner for AboutSidebarNav on isolated inkindo_test_db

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

import { runAboutSidebarNavChecks } from "./test-about-sidebar-nav-cases";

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
  console.log("\n=== PENGUJIAN SIDEBAR OTOMATIS TEMPLATE ABOUT ===");

  const originalCwd = process.cwd();
  const realUploadsDir = path.join(originalCwd, "public", "uploads");
  const beforeUploads = snapshotDirectory(realUploadsDir);

  try {
    await runAboutSidebarNavChecks();

    const afterUploads = snapshotDirectory(realUploadsDir);
    assert.strictEqual(
      beforeUploads.length,
      afterUploads.length,
      "Jumlah berkas di public/uploads tidak boleh berubah."
    );
    for (let i = 0; i < beforeUploads.length; i++) {
      const b = beforeUploads[i];
      const a = afterUploads[i];
      assert.strictEqual(b.relPath, a.relPath, "Path file upload berubah.");
      assert.strictEqual(b.size, a.size, `Ukuran ${b.relPath} berubah.`);
      assert.strictEqual(b.sha256, a.sha256, `Checksum ${b.relPath} berubah.`);
    }

    console.log("✓ Integritas berkas fisik public/uploads 100% terjaga.");
    console.log("\n✅ SELURUH PENGUJIAN SIDEBAR TEMPLATE ABOUT LULUS (100% GREEN)!\n");
  } catch (err) {
    console.error("❌ PENGUJIAN SIDEBAR TEMPLATE ABOUT GAGAL:", err);
    process.exit(1);
  }
}

void main();
