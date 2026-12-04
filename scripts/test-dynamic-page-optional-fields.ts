// scripts/test-dynamic-page-optional-fields.ts
// Isolated regression tests for DynamicPage optional nullable fields persistence

import assert from "node:assert/strict";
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
    const slugA = `uji-opt-fields-${Date.now()}`;
    const slugB = `uji-opt-empty-${Date.now()}`;
    let pageIdA = "";

    await runCheck("1. Create dengan nilai valid (trimmed) pada 5 field opsional", async () => {
      const res = await createDynamicPageAction({
        title: "Halaman Field Opsional",
        slug: slugA,
        template: "ABOUT",
        category: "  Organisasi  ",
        excerpt: "  Ringkasan awal  ",
        content: "<p>Isi halaman tetap utuh.</p>",
        coverImagePath: "  /uploads/news/sample-cover.webp  ",
        coverImageAlt: "  Alt sampul awal  ",
        metaTitle: "  Meta Judul Awal  ",
        metaDescription: "  Meta Deskripsi Awal  ",
        isPublished: true,
      });
      assert.equal(res.success, true);
      assert.ok(res.data);
      pageIdA = res.data.id;
      createdIds.push(pageIdA);
      assert.equal(res.data.category, "Organisasi");
      assert.equal(res.data.coverImagePath, "/uploads/news/sample-cover.webp");
      assert.equal(res.data.coverImageAlt, "Alt sampul awal");
      assert.equal(res.data.metaTitle, "Meta Judul Awal");
      assert.equal(res.data.metaDescription, "Meta Deskripsi Awal");
    });

    await runCheck("2. Create tanpa nilai (undefined/empty/whitespace/null) -> null", async () => {
      const res = await createDynamicPageAction({
        title: "Halaman Tanpa Field Opsional",
        slug: slugB,
        template: "GENERAL",
        category: "   ",
        excerpt: "",
        content: "<p>Konten polos.</p>",
        coverImagePath: null,
        coverImageAlt: "  ",
        metaTitle: undefined,
        metaDescription: "",
        isPublished: true,
      });
      assert.equal(res.success, true);
      assert.ok(res.data);
      createdIds.push(res.data.id);
      assert.equal(res.data.category, null);
      assert.equal(res.data.coverImagePath, null);
      assert.equal(res.data.coverImageAlt, null);
      assert.equal(res.data.metaTitle, null);
      assert.equal(res.data.metaDescription, null);
    });

    await runCheck("3. Partial update tanpa field terkait -> pertahankan nilai sebelumnya", async () => {
      const res = await updateDynamicPageAction({
        id: pageIdA,
        title: "Halaman Field Opsional Diubah",
      });
      assert.equal(res.success, true);
      assert.ok(res.data);
      assert.equal(res.data.category, "Organisasi");
      assert.equal(res.data.coverImagePath, "/uploads/news/sample-cover.webp");
      assert.equal(res.data.coverImageAlt, "Alt sampul awal");
      assert.equal(res.data.metaTitle, "Meta Judul Awal");
      assert.equal(res.data.metaDescription, "Meta Deskripsi Awal");
      assert.ok(res.data.content.includes("Isi halaman tetap utuh."));
    });

    await runCheck("4. Update dengan nilai baru (trimmed)", async () => {
      const res = await updateDynamicPageAction({
        id: pageIdA,
        category: "  Regulasi  ",
        coverImagePath: " /uploads/hero/slide-baru.png ",
        coverImageAlt: "  Alt Baru  ",
        metaTitle: "  Meta Baru  ",
        metaDescription: "  Deskripsi Baru  ",
      });
      assert.equal(res.success, true);
      assert.ok(res.data);
      assert.equal(res.data.category, "Regulasi");
      assert.equal(res.data.coverImagePath, "/uploads/hero/slide-baru.png");
      assert.equal(res.data.coverImageAlt, "Alt Baru");
      assert.equal(res.data.metaTitle, "Meta Baru");
      assert.equal(res.data.metaDescription, "Deskripsi Baru");
    });

    await runCheck("5. Mengosongkan dengan string kosong '' -> simpan null & terbaca null", async () => {
      const res = await updateDynamicPageAction({
        id: pageIdA,
        category: "",
        coverImagePath: "",
        coverImageAlt: "",
        metaTitle: "",
        metaDescription: "",
      });
      assert.equal(res.success, true);
      const reloaded = await getDynamicPageByIdAction(pageIdA);
      assert.equal(reloaded.success, true);
      assert.equal(reloaded.data?.category, null);
      assert.equal(reloaded.data?.coverImagePath, null);
      assert.equal(reloaded.data?.coverImageAlt, null);
      assert.equal(reloaded.data?.metaTitle, null);
      assert.equal(reloaded.data?.metaDescription, null);
      const pub = await getPublicDynamicPageBySlug(slugA);
      assert.equal(pub?.category, null);
      assert.equal(pub?.coverImagePath, null);
      assert.equal(pub?.coverImageAlt, null);
      assert.equal(pub?.metaTitle, null);
      assert.equal(pub?.metaDescription, null);
    });

    await runCheck("6. Whitespace-only -> simpan null", async () => {
      await updateDynamicPageAction({
        id: pageIdA,
        category: "Temp",
        coverImagePath: "/uploads/news/temp.jpg",
        coverImageAlt: "Temp Alt",
        metaTitle: "Temp Meta",
        metaDescription: "Temp Desc",
      });
      const res = await updateDynamicPageAction({
        id: pageIdA,
        category: "   \t ",
        coverImagePath: "  \n ",
        coverImageAlt: "   ",
        metaTitle: "\t  ",
        metaDescription: "   ",
      });
      assert.equal(res.success, true);
      assert.equal(res.data?.category, null);
      assert.equal(res.data?.coverImagePath, null);
      assert.equal(res.data?.coverImageAlt, null);
      assert.equal(res.data?.metaTitle, null);
      assert.equal(res.data?.metaDescription, null);
    });

    await runCheck("7. Null eksplisit -> hapus nilai sebelumnya tanpa merusak konten", async () => {
      await updateDynamicPageAction({
        id: pageIdA,
        category: "Kajian",
        coverImagePath: "/uploads/news/kajian.jpg",
        coverImageAlt: "Kajian Alt",
        metaTitle: "Kajian Meta",
        metaDescription: "Kajian Desc",
      });
      const res = await updateDynamicPageAction({
        id: pageIdA,
        category: null,
        coverImagePath: null,
        coverImageAlt: null,
        metaTitle: null,
        metaDescription: null,
      });
      assert.equal(res.success, true);
      assert.equal(res.data?.category, null);
      assert.equal(res.data?.coverImagePath, null);
      assert.equal(res.data?.coverImageAlt, null);
      assert.equal(res.data?.metaTitle, null);
      assert.equal(res.data?.metaDescription, null);
      assert.ok(res.data?.content.includes("Isi halaman tetap utuh."));
    });

    await runCheck("8. Validasi keamanan coverImagePath menolak URL berbahaya/traversal", async () => {
      const xss = await updateDynamicPageAction({ id: pageIdA, coverImagePath: "javascript:alert(1)" });
      assert.equal(xss.success, false);
      const ext = await updateDynamicPageAction({ id: pageIdA, coverImagePath: "https://evil.com/a.jpg" });
      assert.equal(ext.success, false);
      const trav = await updateDynamicPageAction({ id: pageIdA, coverImagePath: "../secret.png" });
      assert.equal(trav.success, false);
    });

    await runCheck("9. Kontrak buildUpdatePagePayload & DynamicPageModal tidak kirim undefined", () => {
      const payloadWhitespace = buildUpdatePagePayload({
        title: "T",
        finalSlug: "s",
        finalContent: "<p>C</p>",
        customData: null,
        isPublished: false,
        publishedAt: null,
        existing: {
          template: "ABOUT",
          category: "A",
          excerpt: "B",
          coverImagePath: "/uploads/news/a.jpg",
          coverImageAlt: "C",
          metaTitle: "D",
          metaDescription: "E",
        },
        input: { category: " ", coverImagePath: " ", coverImageAlt: " ", metaTitle: " ", metaDescription: " " },
      });
      assert.equal(payloadWhitespace.category, null);
      assert.equal(payloadWhitespace.coverImagePath, null);
      assert.equal(payloadWhitespace.coverImageAlt, null);
      assert.equal(payloadWhitespace.metaTitle, null);
      assert.equal(payloadWhitespace.metaDescription, null);

      const modalSrc = fs.readFileSync(path.join(process.cwd(), "components/admin/DynamicPageModal.tsx"), "utf8");
      assert.ok(!modalSrc.includes("category: formState.category.trim() || undefined"));
      assert.ok(!modalSrc.includes("metaTitle: formState.metaTitle.trim() || undefined"));
      assert.ok(!modalSrc.includes("metaDescription: formState.metaDescription.trim() || undefined"));
      assert.ok(modalSrc.includes("category: formState.category.trim() || null"));
      assert.ok(modalSrc.includes("metaTitle: formState.metaTitle.trim() || null"));
      assert.ok(modalSrc.includes("metaDescription: formState.metaDescription.trim() || null"));
    });
  } finally {
    for (const id of createdIds) {
      await deleteDynamicPageAction(id).catch(() => {});
    }
    await prisma.$disconnect();
  }

  console.log(`\nHasil: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Test suite error:", err);
  process.exit(1);
});
