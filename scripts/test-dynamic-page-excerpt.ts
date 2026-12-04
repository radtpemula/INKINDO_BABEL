// scripts/test-dynamic-page-excerpt.ts
// Isolated regression tests for DynamicPage excerpt persistence & clearing

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { setupTestEnvironment } from "./test-db-helper";

const testDbUrl = setupTestEnvironment();
assert.ok(
  testDbUrl.includes("inkindo_test_db") &&
    !testDbUrl.includes("inkindo_babel_db") &&
    !testDbUrl.includes("dev.db"),
  "Pengujian wajib mengarah ke inkindo_test_db terisolasi."
);

async function main(): Promise<void> {
  const { prisma } = await import("../lib/prisma");
  const { createSessionToken } = await import("../lib/auth/session");
  const {
    createDynamicPageAction,
    updateDynamicPageAction,
    getDynamicPageByIdAction,
    deleteDynamicPageAction,
  } = await import("../lib/admin/dynamic-page-actions");
  const { buildUpdatePagePayload } = await import("../lib/admin/dynamic-page-helpers");
  const { getPublicDynamicPageBySlug } = await import("../lib/public/dynamic-pages");
  const { TemplateRenderer } = await import("../components/dynamic-pages/TemplateRenderer");

  const admin = await prisma.adminUser.findFirst({ where: { isActive: true } });
  assert.ok(admin, "Active admin required in inkindo_test_db");
  process.env.TEST_ADMIN_TOKEN = await createSessionToken({
    userId: admin.id,
    username: admin.username,
    role: admin.role,
  });

  const createdIds: string[] = [];
  let passed = 0;
  let failed = 0;

  const runCheck = async (name: string, fn: () => Promise<void> | void) => {
    try {
      await fn();
      passed += 1;
      console.log(`  [PASS] ${name}`);
    } catch (err) {
      failed += 1;
      console.error(`  [FAIL] ${name}:`, err);
    }
  };

  try {
    let pageId = "";
    const slugA = `uji-excerpt-${Date.now()}`;
    const slugB = `uji-no-excerpt-${Date.now()}`;

    await runCheck("1. Membuat halaman dengan excerpt", async () => {
      const res = await createDynamicPageAction({
        title: "Halaman Uji Excerpt",
        slug: slugA,
        template: "ABOUT",
        category: "Profil",
        excerpt: "Ringkasan awal halaman",
        content: "<p>Konten utama halaman uji yang harus tetap utuh.</p>",
        isPublished: true,
      });
      assert.equal(res.success, true, res.error);
      assert.ok(res.data);
      pageId = res.data.id;
      createdIds.push(pageId);
      assert.equal(res.data.excerpt, "Ringkasan awal halaman");
    });

    await runCheck("2. Memperbarui excerpt dengan teks baru", async () => {
      const res = await updateDynamicPageAction({
        id: pageId,
        excerpt: "  Ringkasan diperbarui  ",
      });
      assert.equal(res.success, true, res.error);
      assert.equal(res.data?.excerpt, "Ringkasan diperbarui");
    });

    await runCheck("3. Menghapus excerpt yang sebelumnya terisi (null & string kosong)", async () => {
      const res = await updateDynamicPageAction({
        id: pageId,
        excerpt: null,
      });
      assert.equal(res.success, true, res.error);
      assert.equal(res.data?.excerpt, null);

      const recheck = await getDynamicPageByIdAction(pageId);
      assert.equal(recheck.success, true);
      assert.equal(recheck.data?.excerpt, null);
    });

    await runCheck("4. Menghapus excerpt menggunakan string kosong & whitespace saja", async () => {
      await updateDynamicPageAction({ id: pageId, excerpt: "Isi sementara" });

      const clearEmpty = await updateDynamicPageAction({ id: pageId, excerpt: "" });
      assert.equal(clearEmpty.success, true, clearEmpty.error);
      assert.equal(clearEmpty.data?.excerpt, null);

      await updateDynamicPageAction({ id: pageId, excerpt: "Isi sebelum spasi" });

      const clearSpace = await updateDynamicPageAction({ id: pageId, excerpt: "   \t\n  " });
      assert.equal(clearSpace.success, true, clearSpace.error);
      assert.equal(clearSpace.data?.excerpt, null);

      const helperPayload = buildUpdatePagePayload({
        title: "T",
        finalSlug: slugA,
        finalContent: "<p>Test</p>",
        customData: null,
        isPublished: true,
        publishedAt: new Date(),
        existing: {
          template: "ABOUT",
          category: "Profil",
          excerpt: "Lama",
          coverImagePath: null,
          coverImageAlt: null,
          metaTitle: null,
          metaDescription: null,
        },
        input: { excerpt: "   " },
      });
      assert.equal(helperPayload.excerpt, null);
    });

    await runCheck("5. Partial update tanpa field excerpt mempertahankan nilai sebelumnya", async () => {
      await updateDynamicPageAction({ id: pageId, excerpt: "Tetap terjaga" });
      const partialRes = await updateDynamicPageAction({ id: pageId, title: "Judul Baru" });
      assert.equal(partialRes.success, true, partialRes.error);
      assert.equal(partialRes.data?.excerpt, "Tetap terjaga");

      const cleared = await updateDynamicPageAction({ id: pageId, excerpt: null });
      assert.equal(cleared.success, true);
      assert.equal(cleared.data?.excerpt, null);
    });

    await runCheck("6. Membaca kembali data & membuat halaman tanpa excerpt", async () => {
      const publicPage = await getPublicDynamicPageBySlug(slugA);
      assert.ok(publicPage);
      assert.equal(publicPage.excerpt, null);

      const noExcerptRes = await createDynamicPageAction({
        title: "Tanpa Excerpt",
        slug: slugB,
        template: "ABOUT",
        excerpt: "   ",
        content: "<p>Isi halaman tanpa ringkasan.</p>",
        isPublished: true,
      });
      assert.equal(noExcerptRes.success, true, noExcerptRes.error);
      assert.ok(noExcerptRes.data);
      createdIds.push(noExcerptRes.data.id);
      assert.equal(noExcerptRes.data.excerpt, null);
    });

    await runCheck("7. Renderer tidak menampilkan kotak excerpt & deskripsi PageHero saat kosong", async () => {
      const publicPage = await getPublicDynamicPageBySlug(slugA);
      assert.ok(publicPage);
      const html = renderToStaticMarkup(React.createElement(TemplateRenderer, { page: publicPage }));
      assert.ok(!html.includes("Ringkasan"), "Excerpt lama tidak boleh muncul");
      assert.ok(!html.includes("Isi sebelum spasi"), "Excerpt spasi tidak boleh muncul");
      assert.ok(!html.includes("&ldquo;&rdquo;"), "Tidak boleh ada tanda kutip kosong");
      assert.ok(!html.includes("“”"), "Tidak boleh ada tanda kutip kosong unicode");
      assert.ok(!html.includes("border-l-4 border-[#D97706]"), "Kotak ringkasan tidak boleh dirender");
    });

    await runCheck("8. Field lain & konten Tiptap tetap utuh + modal mengirim null", async () => {
      const reloaded = await getDynamicPageByIdAction(pageId);
      assert.equal(reloaded.success, true);
      assert.equal(reloaded.data?.title, "Judul Baru");
      assert.equal(reloaded.data?.category, "Profil");
      assert.ok(reloaded.data?.content.includes("Konten utama halaman uji yang harus tetap utuh."));

      const modalSource = fs.readFileSync(
        path.join(process.cwd(), "components/admin/DynamicPageModal.tsx"),
        "utf8"
      );
      assert.ok(modalSource.includes("excerpt: formState.excerpt.trim() || null"));
      assert.ok(!modalSource.includes("excerpt: formState.excerpt.trim() || undefined"));
    });
  } finally {
    for (const id of createdIds) {
      await deleteDynamicPageAction(id).catch(() => undefined);
    }
    await prisma.$disconnect();
  }

  console.log(`\nTotal: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Test fatal error:", err);
  process.exit(1);
});
