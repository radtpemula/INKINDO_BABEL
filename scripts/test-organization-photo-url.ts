import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { setupTestEnvironment } from "./test-db-helper";

setupTestEnvironment();

async function main() {
  const { prisma } = await import("../lib/prisma");
  const { createSessionToken } = await import("../lib/auth/session");
  const {
    isValidMemberPhotoUrl,
    getSafeMemberPhotoUrl,
    findInvalidOrganizationMemberPhotoError,
  } = await import("../lib/security/image-path");
  const {
    createDynamicPageAction,
    updateDynamicPageAction,
    deleteDynamicPageAction,
  } = await import("../lib/admin/dynamic-page-actions");
  const { OrganizationTemplate } = await import(
    "../components/dynamic-pages/OrganizationTemplate"
  );

  const dbUrl = process.env.DATABASE_URL ?? "";
  assert.ok(dbUrl.includes("inkindo_test_db"), "Tests must run on inkindo_test_db");

  let passed = 0;
  let failed = 0;
  const createdIds: string[] = [];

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

  const admin = await prisma.adminUser.findFirst({ where: { isActive: true } });
  assert.ok(admin, "Active admin required in inkindo_test_db");
  process.env.TEST_ADMIN_TOKEN = await createSessionToken({
    userId: admin.id,
    username: admin.username,
    role: admin.role,
  });

  try {
    await runCheck("1. Empty & valid internal paths accepted", () => {
      assert.equal(isValidMemberPhotoUrl(""), true);
      assert.equal(isValidMemberPhotoUrl("   "), true);
      assert.equal(isValidMemberPhotoUrl(null), true);
      assert.equal(isValidMemberPhotoUrl(undefined), true);
      assert.equal(getSafeMemberPhotoUrl(""), null);
      assert.equal(isValidMemberPhotoUrl("/uploads/hero/slide-1.webp"), true);
      assert.equal(isValidMemberPhotoUrl("/uploads/news/inline/img.png"), true);
      assert.equal(isValidMemberPhotoUrl("/images/pengurus/budi.jpg"), true);
      assert.equal(
        getSafeMemberPhotoUrl("  /images/pengurus/budi.jpg  "),
        "/images/pengurus/budi.jpg"
      );
    });

    await runCheck("2. Invalid strings, bare paths, external URLs & XSS rejected", () => {
      const invalidCases = [
        "ads",
        "abc",
        "pengurus/budi.jpg",
        "budi.jpg",
        "/uploads/no-ext",
        "/uploads/avatar.svg",
        "https://example.com/avatar.jpg",
        "http://example.com/avatar.png",
        "//example.com/avatar.jpg",
        "javascript:alert(1)",
        "data:image/png;base64,iVBORw0KGgo=",
        "vbscript:msgbox(1)",
        "/uploads/../etc/passwd.jpg",
        "/uploads/bad\\path.jpg",
        "/uploads/bad%20path.jpg",
      ];
      for (const sample of invalidCases) {
        assert.equal(isValidMemberPhotoUrl(sample), false, `Should reject: ${sample}`);
        assert.equal(getSafeMemberPhotoUrl(sample), null, `Should sanitize to null: ${sample}`);
      }
      assert.ok(
        findInvalidOrganizationMemberPhotoError({
          members: [{ name: "Budi", role: "Ketua", photoUrl: "ads" }],
        })
      );
    });

    await runCheck("3. OrganizationTemplate safely renders invalid & valid photoUrls without crash", () => {
      const html = renderToStaticMarkup(
        React.createElement(OrganizationTemplate, {
          page: {
            id: "test-org-render",
            title: "Struktur Uji",
            slug: "tentang-kami/uji-org",
            template: "ORGANIZATION",
            category: "Organisasi",
            excerpt: "Ringkasan uji",
            rawContent: "",
            sanitizedHtml: "<p>Konten organisasi normal</p>",
            isRichText: true,
            isSupported: true,
            customDataJson: {
              period: "2024 - 2027",
              decreeNumber: "SK-001/2024",
              members: [
                { name: "Pengurus Invalid", role: "Ketua", photoUrl: "ads" },
                { name: "Pengurus XSS", role: "Wakil", photoUrl: "javascript:alert(1)" },
                { name: "Pengurus Eksternal", role: "Sekretaris", photoUrl: "https://evil.com/a.jpg" },
                { name: "Pengurus Kosong", role: "Bendahara", photoUrl: "" },
                { name: "Pengurus Valid", role: "Anggota", photoUrl: "/uploads/hero/valid.webp" },
              ],
            },
            coverImagePath: null,
            coverImageAlt: null,
            metaTitle: null,
            metaDescription: null,
            publishedAt: null,
            views: 0,
          },
        })
      );
      assert.ok(html.includes("Pengurus Invalid"));
      assert.ok(html.includes("Pengurus Valid"));
      assert.ok(html.includes("Periode: 2024 - 2027"));
      assert.ok(html.includes("SK-001/2024"));
      assert.ok(html.includes("Konten organisasi normal"));
      assert.equal(html.includes('src="ads"'), false);
      assert.equal(html.includes("javascript:alert"), false);
      assert.equal(html.includes("evil.com"), false);
      assert.ok(html.includes("valid.webp"));
    });

    await runCheck("4. Server rejects invalid photoUrl on create without saving", async () => {
      const slug = `test-org-invalid-${Date.now()}`;
      const resBad = await createDynamicPageAction({
        title: "Org Invalid",
        slug,
        template: "ORGANIZATION",
        content: "<p>Konten organisasi uji</p>",
        customData: JSON.stringify({
          members: [{ name: "Budi", role: "Ketua", photoUrl: "ads" }],
        }),
        isPublished: false,
      });
      assert.equal(resBad.success, false);
      assert.ok(resBad.error?.includes("tidak valid"));

      const resXss = await createDynamicPageAction({
        title: "Org XSS",
        slug: `${slug}_xss`,
        template: "ORGANIZATION",
        content: "<p>Konten organisasi uji</p>",
        customData: JSON.stringify({
          members: [{ name: "Budi", role: "Ketua", photoUrl: "data:image/png;base64,abc" }],
        }),
        isPublished: false,
      });
      assert.equal(resXss.success, false);

      const resExt = await createDynamicPageAction({
        title: "Org External",
        slug: `${slug}_ext`,
        template: "ORGANIZATION",
        content: "<p>Konten organisasi uji</p>",
        customData: JSON.stringify({
          members: [{ name: "Budi", role: "Ketua", photoUrl: "https://example.com/a.jpg" }],
        }),
        isPublished: false,
      });
      assert.equal(resExt.success, false);
    });

    await runCheck("5. Server saves valid photoUrl & rejects invalid update preserving existing data", async () => {
      const slug = `test-org-valid-${Date.now()}`;
      const created = await createDynamicPageAction({
        title: "Org Valid",
        slug,
        template: "ORGANIZATION",
        content: "<p>Konten organisasi valid</p>",
        customData: JSON.stringify({
          period: "2024 - 2028",
          members: [
            { name: "Andi", role: "Ketua", photoUrl: "/uploads/hero/andi.webp" },
            { name: "Sari", role: "Sekretaris", photoUrl: "" },
          ],
        }),
        isPublished: true,
      });
      assert.equal(created.success, true);
      assert.ok(created.data?.id);
      createdIds.push(created.data.id);

      const failedUpdate = await updateDynamicPageAction({
        id: created.data.id,
        customData: JSON.stringify({
          period: "2024 - 2028",
          members: [{ name: "Andi", role: "Ketua", photoUrl: "abc" }],
        }),
      });
      assert.equal(failedUpdate.success, false);

      const reloaded = await prisma.dynamicPage.findUnique({ where: { id: created.data.id } });
      assert.ok(reloaded?.customData?.includes("/uploads/hero/andi.webp"));
    });
  } finally {
    for (const id of createdIds) {
      await deleteDynamicPageAction(id).catch(() => {});
    }
    delete process.env.TEST_ADMIN_TOKEN;
    await prisma.$disconnect();
  }

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
