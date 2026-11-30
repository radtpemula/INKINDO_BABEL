// scripts/test-dynamic-navigation-pages.ts
// Test cases for Dynamic Page system, templates, slug validations, and public loader

import assert from "node:assert";
import { prisma } from "../lib/prisma";
import {
  createDynamicPageAction,
  updateDynamicPageAction,
  deleteDynamicPageAction,
  toggleDynamicPagePublishAction,
} from "../lib/admin/dynamic-page-actions";
import { getPublicDynamicPageBySlug } from "../lib/public/dynamic-pages";
import { CONTENT_MARKER_V1_HTML } from "../lib/security";
import {
  parseCustomDataSafe,
  serializeCustomData,
  type OrganizationCustomData,
} from "../components/admin/template-fields";
import { runCheck, type CheckCounter } from "./test-upload-on-submit-harness";

export async function runDynamicPageChecks(counter: CheckCounter): Promise<void> {
  let aboutPageId = "";
  let servicesPageId = "";

  await runCheck(counter, "Page 1: Create dynamic page with ABOUT template & Tiptap HTML", async () => {
    const rawHtml = `${CONTENT_MARKER_V1_HTML}<p>Profil <strong>lengkap</strong> organisasi INKINDO Bangka Belitung.</p>`;
    const res = await createDynamicPageAction({
      title: "Profil Dewan Pengurus",
      slug: "profil-dewan-pengurus",
      template: "ABOUT",
      category: "Tentang Organisasi",
      excerpt: "Mengenal dewan pengurus INKINDO Bangka Belitung.",
      content: rawHtml,
      customData: JSON.stringify({
        vision: "Menjadi asosiasi konsultan terkemuka di Bangka Belitung.",
        mission: ["Meningkatkan kompetensi anggota", "Membangun kemitraan strategis"],
      }),
      isPublished: true,
    });

    assert.strictEqual(res.success, true, res.error);
    assert.ok(res.data?.id);
    aboutPageId = res.data.id;

    const inDb = await prisma.dynamicPage.findUnique({ where: { id: aboutPageId } });
    assert.strictEqual(inDb?.slug, "profil-dewan-pengurus");
    assert.strictEqual(inDb?.template, "ABOUT");
    assert.strictEqual(inDb?.isPublished, true);
  });

  await runCheck(counter, "Page 2: Create dynamic page with SERVICES template & structured steps", async () => {
    const res = await createDynamicPageAction({
      title: "Layanan Advokasi Hukum",
      slug: "layanan/advokasi-hukum",
      template: "SERVICES",
      category: "Layanan",
      excerpt: "Pendampingan hukum untuk badan usaha konsultan.",
      content: "<p>Penjelasan lengkap mekanisme advokasi hukum bagi anggota.</p>",
      customData: JSON.stringify({
        steps: [
          { stepNumber: 1, title: "Pengajuan Permohonan", description: "Mengisi formulir konsultasi." },
          { stepNumber: 2, title: "Telaah Dokumen", description: "Tim hukum menelaah kasus." },
        ],
        requirements: ["KTA INKINDO aktif", "Surat kuasa badan usaha"],
      }),
      isPublished: true,
    });

    assert.strictEqual(res.success, true, res.error);
    assert.ok(res.data?.id);
    servicesPageId = res.data.id;
  });

  await runCheck(counter, "Page 3: Reject invalid slug format (uppercase, spaces, special chars)", async () => {
    const res1 = await createDynamicPageAction({
      title: "Halaman Error",
      slug: "Slug Dengan Spasi",
      content: "<p>Konten tes</p>",
    });
    assert.strictEqual(res1.success, false);
    assert.ok(res1.error?.toLowerCase().includes("format"));

    const res2 = await createDynamicPageAction({
      title: "Halaman Error 2",
      slug: "layanan//ganda",
      content: "<p>Konten tes</p>",
    });
    assert.strictEqual(res2.success, false);
  });

  await runCheck(counter, "Page 4: Reject reserved slug collisions", async () => {
    const reservedSlugs = [
      "babel-and-adt/halaman-baru",
      "api/data-baru",
      "tentang-kami/profil",
      "images/foto-baru",
      "uploads/file-baru",
      "login",
    ];

    for (const slug of reservedSlugs) {
      const res = await createDynamicPageAction({
        title: "Test Reserved",
        slug,
        content: "<p>Test konten</p>",
      });
      assert.strictEqual(res.success, false, `Slug '${slug}' harus ditolak karena reserved`);
      assert.ok(
        res.error?.includes("sistem") || res.error?.includes("khusus") || res.error?.includes("statis")
      );
    }
  });

  await runCheck(counter, "Page 5: Reject duplicate slug (P2002 collision)", async () => {
    const res = await createDynamicPageAction({
      title: "Duplikat Profil",
      slug: "profil-dewan-pengurus",
      content: "<p>Konten duplikat</p>",
    });
    assert.strictEqual(res.success, false);
    assert.ok(res.error?.includes("sudah digunakan"));
  });

  await runCheck(counter, "Page 6: Reject invalid customData JSON", async () => {
    const res = await createDynamicPageAction({
      title: "Invalid JSON Page",
      slug: "invalid-json-page",
      content: "<p>Konten</p>",
      customData: "{not valid json:",
    });
    assert.strictEqual(res.success, false);
    assert.ok(res.error?.includes("JSON"));
  });

  await runCheck(counter, "Page 7: Public dynamic page loader returns sanitized data & customData", async () => {
    const publicPage = await getPublicDynamicPageBySlug("profil-dewan-pengurus");
    assert.ok(publicPage, "Halaman harus ditemukan oleh public loader");
    assert.strictEqual(publicPage.template, "ABOUT");
    assert.strictEqual(publicPage.isRichText, true);
    assert.strictEqual(publicPage.isSupported, true);
    assert.ok(publicPage.sanitizedHtml.includes("<strong>lengkap</strong>"));
    assert.strictEqual(typeof publicPage.customDataJson.vision, "string");

    const hierPage = await getPublicDynamicPageBySlug("layanan/advokasi-hukum");
    assert.ok(hierPage, "Halaman hierarkis harus ditemukan");
    assert.strictEqual(hierPage.template, "SERVICES");
    assert.ok(Array.isArray(hierPage.customDataJson.steps));
  });

  await runCheck(counter, "Page 8: Unpublished & non-existent & reserved slugs return null", async () => {
    // Unpublish services page
    await toggleDynamicPagePublishAction(servicesPageId, false);

    const unpublished = await getPublicDynamicPageBySlug("layanan/advokasi-hukum");
    assert.strictEqual(unpublished, null, "Halaman unpublished harus return null");

    const nonExistent = await getPublicDynamicPageBySlug("tidak-ada-halaman-ini");
    assert.strictEqual(nonExistent, null);

    const reserved = await getPublicDynamicPageBySlug("babel-and-adt/dashboard");
    assert.strictEqual(reserved, null);
  });

  await runCheck(counter, "Page 9: Update dynamic page content, template & customData", async () => {
    const updateRes = await updateDynamicPageAction({
      id: aboutPageId,
      title: "Profil Dewan Pengurus (Diperbarui)",
      template: "ORGANIZATION",
      customData: JSON.stringify({ period: "2026-2030" }),
    });
    assert.strictEqual(updateRes.success, true);

    const updated = await prisma.dynamicPage.findUnique({ where: { id: aboutPageId } });
    assert.strictEqual(updated?.title, "Profil Dewan Pengurus (Diperbarui)");
    assert.strictEqual(updated?.template, "ORGANIZATION");
  });

  await runCheck(counter, "Page 10: Delete dynamic page cleans record without affecting other data", async () => {
    const del1 = await deleteDynamicPageAction(aboutPageId);
    assert.strictEqual(del1.success, true);
    const del2 = await deleteDynamicPageAction(servicesPageId);
    assert.strictEqual(del2.success, true);

    const check1 = await prisma.dynamicPage.findUnique({ where: { id: aboutPageId } });
    assert.strictEqual(check1, null);
  });

  await runCheck(counter, "Page 11: Visual template payload parsing and public rendering for ORGANIZATION", async () => {
    const rawOrgData: OrganizationCustomData = {
      period: "2023 - 2026",
      decreeNumber: "SK-DPP/012/INKINDO/2023",
      members: [
        {
          name: "Ir. Budi Santoso, MT",
          role: "Ketua Dewan Pengurus",
          department: "Pengurus Harian",
          photoUrl: "/images/pengurus/budi.jpg",
        },
      ],
    };

    const serialized = serializeCustomData(rawOrgData);
    const parsedBack = parseCustomDataSafe<OrganizationCustomData>(serialized);
    assert.strictEqual(parsedBack.period, "2023 - 2026");
    assert.strictEqual(parsedBack.decreeNumber, "SK-DPP/012/INKINDO/2023");
    assert.strictEqual(parsedBack.members?.[0]?.name, "Ir. Budi Santoso, MT");

    const pageRes = await createDynamicPageAction({
      title: "Struktur Kepengurusan Provinsi",
      slug: "organisasi/struktur-kepengurusan",
      template: "ORGANIZATION",
      content: "<p>Daftar lengkap dewan pengurus provinsi kepulauan bangka belitung.</p>",
      customData: serialized,
      isPublished: true,
    });
    assert.strictEqual(pageRes.success, true);
    const orgPageId = pageRes.data!.id;

    const publicPage = await getPublicDynamicPageBySlug("organisasi/struktur-kepengurusan");
    assert.ok(publicPage);
    assert.strictEqual(publicPage.template, "ORGANIZATION");
    assert.strictEqual(publicPage.customDataJson.period, "2023 - 2026");
    assert.strictEqual(publicPage.customDataJson.decreeNumber, "SK-DPP/012/INKINDO/2023");
    const publicMembers = publicPage.customDataJson.members as readonly { name: string; role: string }[];
    assert.strictEqual(publicMembers[0].name, "Ir. Budi Santoso, MT");
    assert.strictEqual(publicMembers[0].role, "Ketua Dewan Pengurus");

    const delRes = await deleteDynamicPageAction(orgPageId);
    assert.strictEqual(delRes.success, true);
  });
}
