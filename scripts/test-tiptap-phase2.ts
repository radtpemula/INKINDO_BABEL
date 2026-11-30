import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setupTestEnvironment } from "./test-db-helper";

setupTestEnvironment();

import { prisma } from "../lib/prisma";
import { createSessionToken } from "../lib/auth/session";
import {
  createNewsArticleAction,
  updateNewsArticleAction,
  deleteNewsArticleAction,
} from "../lib/admin/news-actions";
import {
  createDynamicPageAction,
  updateDynamicPageAction,
  deleteDynamicPageAction,
} from "../lib/admin/dynamic-page-actions";
import { getPublicNewsBySlug } from "../lib/public/news";
import { getPublicDynamicPageBySlug } from "../lib/public/dynamic-pages";
import { CONTENT_MARKER_V1_HTML, encodeArticleContent } from "../lib/security/content-format";
import { runTiptapPhase2UnitCases } from "./test-tiptap-phase2-cases";

function snapshotUploadsDir(dirPath: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!fs.existsSync(dirPath)) return map;
  const walk = (current: string) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else map.set(path.relative(dirPath, full), crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex"));
    }
  };
  walk(dirPath);
  return map;
}

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ [PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(err);
  }
}

async function main() {
  console.log("=== INKINDO BABEL: TIPTAP ADVANCED TAHAP 2 TEST SUITE ===\n");
  assert.ok(process.env.DATABASE_URL?.includes("inkindo_test_db"), "Tests must use isolated inkindo_test_db");

  const uploadsDir = path.resolve(process.cwd(), "public/uploads");
  const uploadsBefore = snapshotUploadsDir(uploadsDir);

  await runTiptapPhase2UnitCases(test);

  const admin = await prisma.adminUser.findFirst({ where: { isActive: true } });
  assert.ok(admin, "Active admin must exist in inkindo_test_db");
  process.env.TEST_ADMIN_TOKEN = await createSessionToken({
    userId: admin.id,
    username: admin.username,
    role: admin.role,
  });

  const sampleHtml = encodeArticleContent(
    [
      '<p class="editor-indent-2"><mark data-color="#FEF08A" style="background-color: #FEF08A">Sorotan</mark> <a href="https://inkindo.org"><strong>Tautan</strong></a></p>',
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"><span></span></label><p>Item Cek</p></li></ul>',
      '<table style="min-width: 288px"><tbody><tr><th colspan="2">Kolom Gabung</th></tr><tr><td>A</td><td>B</td></tr></tbody></table>',
      '<script>alert("xss")</script>',
    ].join(""),
    CONTENT_MARKER_V1_HTML
  );

  await test("4.1 NewsArticle save -> public render -> reload/edit preserves table, checklist, indent, link, and strips XSS", async () => {
    const slug = `uji-phase2-news-${Date.now()}`;
    const created = await createNewsArticleAction({
      title: "Uji Tahap 2 Berita",
      slug,
      category: "Berita",
      excerpt: "Ringkasan uji fitur Tiptap Tahap 2 pada modul berita.",
      content: sampleHtml,
      isPublished: true,
    });
    assert.ok(created.success && created.data, created.error);
    try {
      const pub = await getPublicNewsBySlug(slug);
      assert.ok(pub && pub.content, "Published news must load");
      assert.ok(pub.content.includes("<table") && pub.content.includes('colspan="2"'), "Table saved intact");
      assert.ok(pub.content.includes('data-type="taskList"') && pub.content.includes('data-checked="true"'), "Checklist saved intact");
      assert.ok(pub.content.includes("editor-indent-2"), "Indent preserved");
      assert.ok(!pub.content.includes("<script"), "XSS stripped on save");

      const updated = await updateNewsArticleAction({ id: created.data.id, content: created.data.content });
      assert.ok(updated.success && updated.data?.content.includes("<table"), "Re-edit preserves table/checklist/indent");
    } finally {
      await deleteNewsArticleAction(created.data.id);
    }
  });

  await test("4.2 DynamicPage save -> public render -> reload/edit preserves table, checklist, indent, and strips XSS", async () => {
    const slug = `uji-phase2-page-${Date.now()}`;
    const created = await createDynamicPageAction({
      title: "Uji Tahap 2 Halaman",
      slug,
      template: "GENERAL",
      excerpt: "Ringkasan uji halaman dinamis tahap 2.",
      content: sampleHtml,
      isPublished: true,
    });
    assert.ok(created.success && created.data, created.error);
    try {
      const pub = await getPublicDynamicPageBySlug(slug);
      assert.ok(pub && pub.isRichText, "Published dynamic page must load");
      assert.ok(pub.sanitizedHtml.includes("<table") && pub.sanitizedHtml.includes('data-type="taskList"'), "Public renderer keeps table & checklist");
      assert.ok(pub.sanitizedHtml.includes("editor-indent-2") && pub.sanitizedHtml.includes('disabled="disabled"'), "Public indent & read-only checkbox active");
      assert.ok(!pub.sanitizedHtml.includes("<script"), "XSS absent in public HTML");

      const updated = await updateDynamicPageAction({ id: created.data.id, content: created.data.content });
      assert.ok(updated.success && updated.data?.content.includes("editor-indent-2"), "Re-edit preserves formatting");
    } finally {
      await deleteDynamicPageAction(created.data.id);
    }
  });

  const uploadsAfter = snapshotUploadsDir(uploadsDir);
  assert.deepStrictEqual(uploadsAfter, uploadsBefore, "public/uploads must remain 100% unchanged");
  await prisma.$disconnect();

  console.log(`\n========================================`);
  console.log(`TEST RESULTS: ${passed} passed, ${failed} failed`);
  console.log(`========================================\n`);
  if (failed > 0) process.exit(1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
