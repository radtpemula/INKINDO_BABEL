// scripts/test-hero-breadcrumb.ts
// Isolated test runner for PageHero dynamic label & breadcrumb hierarchy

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

import { runHeroBreadcrumbChecks } from "./test-hero-breadcrumb-cases";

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
  console.log("\n=== PENGUJIAN LABEL HERO & BREADCRUMB DINAMIS ===");
  const realUploadsDir = path.join(process.cwd(), "public", "uploads");
  const beforeUploads = snapshotDirectory(realUploadsDir);

  try {
    await runHeroBreadcrumbChecks();

    const afterUploads = snapshotDirectory(realUploadsDir);
    assert.strictEqual(beforeUploads.length, afterUploads.length);
    for (let i = 0; i < beforeUploads.length; i++) {
      assert.strictEqual(beforeUploads[i].relPath, afterUploads[i].relPath);
      assert.strictEqual(beforeUploads[i].size, afterUploads[i].size);
      assert.strictEqual(beforeUploads[i].sha256, afterUploads[i].sha256);
    }

    console.log("  ✓ Integritas berkas fisik public/uploads 100% terjaga.");
    console.log("\n✅ SELURUH PENGUJIAN LABEL HERO & BREADCRUMB LULUS (100% GREEN)!\n");
  } catch (err) {
    console.error("\n❌ PENGUJIAN GAGAL:", err);
    process.exitCode = 1;
  }
}

void main();
