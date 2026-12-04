// scripts/test-tiptap-public-rendering.ts
// Isolated regression tests for Tiptap public rendering consistency (color + bold, nested marks, sanitizer, CSS, DB roundtrip)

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
  const { sanitizeNewsHtml } = await import("../lib/security/content-sanitizer");
  const { CONTENT_MARKER_V1_HTML, encodeArticleContent, parseArticleContent } = await import(
    "../lib/security/content-format"
  );
  const { createDynamicPageAction, deleteDynamicPageAction } = await import(
    "../lib/admin/dynamic-page-actions"
  );
  const { createNewsArticleAction, deleteNewsArticleAction } = await import(
    "../lib/admin/news-actions"
  );
  const { getPublicDynamicPageBySlug } = await import("../lib/public/dynamic-pages");
  const { ContentRenderer } = await import("../components/dynamic-pages/ContentRenderer");

  const admin = await prisma.adminUser.findFirst({ where: { isActive: true } });
  assert.ok(admin, "Active admin required in inkindo_test_db");
  process.env.TEST_ADMIN_TOKEN = await createSessionToken({
    userId: admin.id,
    username: admin.username,
    role: admin.role,
  });

  const createdPageIds: string[] = [];
  const createdNewsIds: string[] = [];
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

  console.log("=== Test Tiptap Public Rendering Consistency ===");

  try {
    await runCheck("1. CSS globals.css & editor-styles.ts inherit color on strong & mark without !important", () => {
      const globalsCss = fs.readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
      const editorCss = fs.readFileSync(
        path.join(process.cwd(), "components/admin/editor/editor-styles.ts"),
        "utf8"
      );
      const strongMatch = globalsCss.match(/\.article-rich-content strong\s*\{[\s\S]*?\}/);
      assert.ok(strongMatch, ".article-rich-content strong rule must exist");
      assert.ok(strongMatch[0].includes("color: inherit"), "strong must inherit color from parent span");
      assert.ok(!strongMatch[0].includes("#0F172A"), "strong must not override parent color with #0F172A");
      assert.ok(!strongMatch[0].includes("!important"), "strong must not use !important");

      const publicMarkMatch = globalsCss.match(/\.article-rich-content mark\s*\{[\s\S]*?\}/);
      assert.ok(publicMarkMatch && publicMarkMatch[0].includes("color: inherit"), "public mark must inherit color");
      const editorMarkMatch = editorCss.match(/\.tiptap mark\s*\{[\s\S]*?\}/);
      assert.ok(editorMarkMatch && editorMarkMatch[0].includes("color: inherit"), "editor mark must inherit color");
    });

    await runCheck("2. CSS preserves default website colors for uncolored text & headings", () => {
      const globalsCss = fs.readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
      const rootMatch = globalsCss.match(/\.article-rich-content\s*\{[\s\S]*?\}/);
      const h1Match = globalsCss.match(/\.article-rich-content h1\s*\{[\s\S]*?\}/);
      const h2Match = globalsCss.match(/\.article-rich-content h2\s*\{[\s\S]*?\}/);
      assert.ok(rootMatch?.[0].includes("color: #1E293B"), "default body color #1E293B preserved");
      assert.ok(h1Match?.[0].includes("color: #0F172A"), "default h1 color #0F172A preserved");
      assert.ok(h2Match?.[0].includes("color: #0F172A"), "default h2 color #0F172A preserved");
    });

    await runCheck("3. Sanitizer preserves color without bold & color with bold in both mark orders", () => {
      const plainColor = sanitizeNewsHtml('<p><span style="color: #D97706">Amber Only</span></p>');
      assert.ok(plainColor.includes("color:#D97706") || plainColor.includes("color: #D97706"));

      const colorThenBold = sanitizeNewsHtml(
        '<p><span style="color: #D97706"><strong>PROFIL ORGANISASI</strong></span></p>'
      );
      assert.ok(colorThenBold.includes("color:") && colorThenBold.includes("<strong>PROFIL ORGANISASI</strong>"));

      const boldThenColor = sanitizeNewsHtml(
        '<p><strong><span style="color: #D97706">PROFIL ORGANISASI</span></strong></p>'
      );
      assert.ok(boldThenColor.includes("<strong>") && boldThenColor.includes("color:"));
    });

    await runCheck("4. Sanitizer preserves color + italic + underline, headings H1-H4, font-size, font-family & highlight", () => {
      const italicUnderline = sanitizeNewsHtml(
        '<p><span style="color: #2563EB"><em><u>Biru Miring Garis Bawah</u></em></span></p>'
      );
      assert.ok(
        italicUnderline.includes("color:") &&
          italicUnderline.includes("<em>") &&
          italicUnderline.includes("<u>")
      );

      const coloredHeading = sanitizeNewsHtml(
        '<h2><span style="color: #D97706"><strong>Subjudul Berwarna</strong></span></h2>'
      );
      assert.ok(coloredHeading.includes("<h2>") && coloredHeading.includes("color:") && coloredHeading.includes("<strong>"));

      const combo = sanitizeNewsHtml(
        "<p><span style=\"color: #D97706; font-family: Georgia, serif; font-size: 20px\"><strong>Kombo</strong></span></p>"
      );
      assert.ok(
        combo.includes("color:") &&
          combo.includes("font-family:") &&
          combo.includes("font-size:20px") &&
          combo.includes("<strong>Kombo</strong>")
      );

      const uncoloredBold = sanitizeNewsHtml("<p><strong>Tebal Standar</strong></p>");
      assert.equal(uncoloredBold, "<p><strong>Tebal Standar</strong></p>");

      const highlightColor = sanitizeNewsHtml(
        '<p><span style="color: #DC2626"><mark data-color="#FEF08A" style="background-color: #FEF08A"><strong>Sorot Merah</strong></mark></span></p>'
      );
      assert.ok(
        highlightColor.includes("color:") &&
          highlightColor.includes("background-color:") &&
          highlightColor.includes("<strong>Sorot Merah</strong>")
      );
    });

    await runCheck("5. Sanitizer rejects dangerous CSS & HTML injection while keeping safe formatting", () => {
      const dirty = sanitizeNewsHtml(
        '<p><span style="color: #D97706; position: fixed; background-image: url(javascript:alert(1)); width: expression(alert(1))"><strong>Aman</strong></span><script>alert(1)</script><img src="x" onerror="alert(2)"></p>'
      );
      assert.ok(!dirty.includes("<script"), "script stripped");
      assert.ok(!dirty.includes("onerror"), "onerror stripped");
      assert.ok(!dirty.includes("position"), "position stripped");
      assert.ok(!dirty.includes("javascript:"), "javascript: stripped");
      assert.ok(!dirty.includes("expression"), "expression stripped");
      assert.ok(dirty.includes("color:") && dirty.includes("<strong>Aman</strong>"));
    });

    await runCheck("6. DB roundtrip DynamicPage preserves colored bold PROFIL ORGANISASI in public ContentRenderer", async () => {
      const slug = `test-render-page-${Date.now()}`;
      const richHtml =
        '<h2><span style="color: #D97706"><strong>PROFIL ORGANISASI</strong></span></h2><p><span style="color: #D97706"><strong>Teks Amber Bold</strong></span> dan <strong>Tebal Biasa</strong></p>';
      const created = await createDynamicPageAction({
        title: "Uji Render Publik Halaman",
        slug,
        template: "ABOUT",
        content: richHtml,
        isPublished: true,
      });
      assert.equal(created.success, true, created.error);
      assert.ok(created.data);
      createdPageIds.push(created.data.id);

      const publicPage = await getPublicDynamicPageBySlug(slug);
      assert.ok(publicPage, "Published DynamicPage must be loaded");
      const renderedHtml = renderToStaticMarkup(React.createElement(ContentRenderer, { page: publicPage }));
      assert.ok(renderedHtml.includes('class="article-rich-content'), "uses shared article-rich-content");
      assert.ok(
        renderedHtml.includes("color:#D97706") || renderedHtml.includes("color: #D97706"),
        "preserves #D97706 color in public HTML"
      );
      assert.ok(renderedHtml.includes("<strong>PROFIL ORGANISASI</strong>"), "preserves strong tag");
    });

    await runCheck("7. DB roundtrip NewsArticle preserves colored bold & combo formatting in public article parser", async () => {
      const newsHtml = encodeArticleContent(
        '<p><span style="color: #D97706; font-size: 18px"><strong>BERITA AMBER</strong></span></p>',
        CONTENT_MARKER_V1_HTML
      );
      const created = await createNewsArticleAction({
        title: `Uji Render Berita ${Date.now()}`,
        category: "Kegiatan",
        excerpt: "Ringkasan uji konsistensi render.",
        content: newsHtml,
        isPublished: true,
      });
      assert.equal(created.success, true, created.error);
      assert.ok(created.data);
      createdNewsIds.push(created.data.id);

      const row = await prisma.newsArticle.findUnique({ where: { id: created.data.id } });
      assert.ok(row, "NewsArticle must exist in inkindo_test_db");
      const parsed = parseArticleContent(row.content);
      assert.equal(parsed.isRichText, true);
      assert.equal(parsed.isSupported, true);
      const cleanPublic = sanitizeNewsHtml(parsed.body);
      assert.ok(cleanPublic.includes("color:") && cleanPublic.includes("<strong>BERITA AMBER</strong>"));
    });
  } finally {
    for (const id of createdPageIds) {
      await deleteDynamicPageAction(id);
    }
    for (const id of createdNewsIds) {
      await deleteNewsArticleAction(id);
    }
    await prisma.$disconnect();
  }

  console.log(`\nTotal: ${passed} lulus, ${failed} gagal`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
