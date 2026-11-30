import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { getSchema } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { NextRequest } from "next/server";
import {
  ArticleImage,
  readArticleImageSize,
  readArticleImageAlign,
} from "../components/admin/article-image-extension";
import { snapWidthPercentToPreset } from "../components/admin/editor/ArticleImageNodeView";
import { ArticleImageControls } from "../components/admin/editor/ArticleImageControls";
import { RichTextEditor } from "../components/admin/RichTextEditor";
import { sanitizeNewsHtml } from "../lib/security/content-sanitizer";
import { isNewsInlineImageReferenced } from "../lib/security/image-reference";
import { POST as uploadInlineImageRoute } from "../app/api/admin/news-inline-upload/route";
import { createNewsArticleAction, deleteNewsArticleAction } from "../lib/admin/news-actions";
import {
  createDynamicPageAction,
  getDynamicPageByIdAction,
  updateDynamicPageAction,
  deleteDynamicPageAction,
} from "../lib/admin/dynamic-page-actions";
import { rollbackDraftInlineUploadsAction } from "../lib/admin/news-inline-action";

const VALID_1X1_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

export interface Phase3Context {
  readonly tempRoot: string;
  readonly token: string;
  readonly createdNewsIds: string[];
  readonly createdPageIds: string[];
}

function renderImageNodeSpec(attrs: Record<string, string>) {
  const schema = getSchema([StarterKit.configure({ link: { openOnClick: false } }), ArticleImage]);
  const node = schema.nodes.articleImage.create(attrs);
  const renderFn = ArticleImage.config.renderHTML;
  assert.ok(renderFn, "ArticleImage renderHTML harus tersedia");
  return renderFn.call(
    {
      name: ArticleImage.name,
      options: ArticleImage.options,
      storage: ArticleImage.storage,
      parent: undefined,
      type: schema.nodes.articleImage,
    },
    { node, HTMLAttributes: {} }
  );
}

async function uploadInlineTemp(token: string, name: string): Promise<{ publicPath: string; uploadToken: string }> {
  const formData = new FormData();
  formData.append("file", new File([VALID_1X1_PNG], name, { type: "image/png" }));
  const req = new NextRequest("http://localhost:3000/api/admin/news-inline-upload", {
    method: "POST",
    headers: { cookie: `inkindo_admin_session=${token}` },
    body: formData,
  });
  const res = await uploadInlineImageRoute(req);
  const body = (await res.json()) as {
    success?: boolean;
    data?: { publicPath?: string; uploadToken?: string };
  };
  assert.equal(res.status, 201);
  assert.ok(body.success && body.data?.publicPath && body.data?.uploadToken);
  return { publicPath: body.data.publicPath, uploadToken: body.data.uploadToken };
}

export async function runPhase3Checks(ctx: Phase3Context): Promise<number> {
  let passed = 0;

  // 1. Snap resize presets & ArticleImage size/align serialization
  assert.equal(snapWidthPercentToPreset(20), "25");
  assert.equal(snapWidthPercentToPreset(50), "50");
  assert.equal(snapWidthPercentToPreset(75), "75");
  assert.equal(snapWidthPercentToPreset(95), "100");
  assert.equal(readArticleImageSize("block rounded-lg w-1/4 mx-auto"), "25");
  assert.equal(readArticleImageAlign("block rounded-lg w-1/4 ml-auto"), "right");

  const testSrc = "/uploads/news/inline/inline-1790000000000-abcdef1234567890abcdef1234567890.png";
  const spec25Left = renderImageNodeSpec({
    src: testSrc,
    alt: "Foto Proyek",
    caption: "Keterangan awal",
    size: "25",
    align: "left",
  });
  assert.deepStrictEqual(spec25Left, [
    "figure",
    { class: "my-6" },
    ["img", { src: testSrc, alt: "Foto Proyek", class: "block rounded-lg w-1/4" }],
    ["figcaption", { class: "text-xs text-slate-500 italic mt-2 text-center" }, "Keterangan awal"],
  ]);
  console.log("  ✓ 1. Preset 25/50/75/100%, snap resize, alignment, dan caption terserialisasi utuh");
  passed++;

  const specNoCaption = renderImageNodeSpec({
    src: testSrc,
    alt: "Alt Baru",
    caption: "",
    size: "75",
    align: "right",
  });
  assert.deepStrictEqual(specNoCaption, [
    "figure",
    { class: "my-6" },
    ["img", { src: testSrc, alt: "Alt Baru", class: "block rounded-lg w-3/4 ml-auto" }],
  ]);

  const controlsHtml = renderToString(
    React.createElement(ArticleImageControls, {
      alt: "Alt",
      caption: "Ada caption",
      size: "25",
      align: "center",
      onUpdate: () => undefined,
    })
  ).replace(/<!-- -->/g, "");
  assert.ok(controlsHtml.includes("25%") && controlsHtml.includes("100%"));
  assert.ok(controlsHtml.includes("Alt &amp; Caption"));
  assert.ok(controlsHtml.includes("Hapus Caption"));
  assert.ok(!controlsHtml.includes("<form") && !controlsHtml.includes('type="submit"'));
  console.log("  ✓ 2. Kontrol ukuran/posisi/alt/hapus caption bebas <form> & type='submit'");
  passed++;

  // 3. Server sanitizer preserves w-1/4 + strips dangerous image/caption attributes
  const safeSanitized = sanitizeNewsHtml(
    `<figure class="my-6"><img src="${testSrc}" alt="Aman" class="block rounded-lg w-1/4 ml-auto" style="width:9999px" onerror="alert(1)"><figcaption class="text-xs text-slate-500 italic mt-2 text-center" style="position:fixed"><script>alert(1)</script>Caption Aman</figcaption></figure>`
  );
  assert.ok(safeSanitized.includes("w-1/4"));
  assert.ok(safeSanitized.includes("ml-auto"));
  assert.ok(safeSanitized.includes("Caption Aman"));
  assert.ok(!safeSanitized.includes("onerror"));
  assert.ok(!safeSanitized.includes("9999px"));
  assert.ok(!safeSanitized.includes("<script"));
  assert.ok(!safeSanitized.includes("position:fixed"));

  const blockedUrlHtml = sanitizeNewsHtml(`<figure><img src="javascript:alert(1)" alt="XSS"></figure>`);
  assert.ok(!blockedUrlHtml.includes("javascript:"));
  console.log("  ✓ 3. Sanitizer mempertahankan w-1/4 & figcaption aman serta membuang atribut XSS");
  passed++;

  // 4. Cross-module reference safety between NewsArticle & DynamicPage
  const imgA = await uploadInlineTemp(ctx.token, "shared-a.png");
  const imgB = await uploadInlineTemp(ctx.token, "page-b.png");
  const diskA = path.join(ctx.tempRoot, "public", imgA.publicPath);
  const diskB = path.join(ctx.tempRoot, "public", imgB.publicPath);
  assert.ok(fs.existsSync(diskA) && fs.existsSync(diskB));

  const newsRes = await createNewsArticleAction({
    title: "Berita Uji Tahap 3 Gambar Inline",
    slug: `uji-tahap3-news-${Date.now()}`,
    category: "Berita",
    excerpt: "Ringkasan uji lintas modul gambar inline.",
    content: `<figure class="my-6"><img src="${imgA.publicPath}" alt="Shared" class="block rounded-lg w-1/2 mx-auto"></figure><p>Isi berita uji valid.</p>`,
    authorName: "Admin Uji",
    isPublished: false,
    inlineUploads: [imgA],
  });
  assert.ok(newsRes.success && newsRes.data);
  ctx.createdNewsIds.push(newsRes.data.id);

  const pageSlug = `uji-tahap3-page-${Date.now()}`;
  const pageRes = await createDynamicPageAction({
    title: "Halaman Uji Gambar Tahap 3",
    slug: pageSlug,
    template: "GENERAL",
    content: `<figure class="my-6"><img src="${imgA.publicPath}" alt="Shared Page" class="block rounded-lg w-1/4 ml-auto"><figcaption class="text-xs text-slate-500 italic mt-2 text-center">Cap A</figcaption></figure><figure class="my-6"><img src="${imgB.publicPath}" alt="Page Only" class="block rounded-lg w-full mx-auto"></figure>`,
    isPublished: false,
    inlineUploads: [imgA, imgB],
  });
  assert.ok(pageRes.success && pageRes.data);
  ctx.createdPageIds.push(pageRes.data.id);

  await deleteNewsArticleAction(newsRes.data.id);
  assert.equal(await isNewsInlineImageReferenced(imgA.publicPath), true);
  assert.equal(fs.existsSync(diskA), true);

  const pageRead = await getDynamicPageByIdAction(pageRes.data.id);
  assert.ok(pageRead.success && pageRead.data);
  assert.ok(pageRead.data.content.includes("w-1/4"));
  assert.ok(pageRead.data.content.includes("Cap A"));

  const pageUpdate = await updateDynamicPageAction({
    id: pageRes.data.id,
    content: `<figure class="my-6"><img src="${imgA.publicPath}" alt="Alt Diedit" class="block rounded-lg w-3/4 mx-auto"></figure>`,
  });
  assert.ok(pageUpdate.success && pageUpdate.data);
  assert.equal(fs.existsSync(diskB), false);
  assert.equal(fs.existsSync(diskA), true);
  assert.ok(pageUpdate.data.content.includes(imgA.publicPath));
  assert.ok(!pageUpdate.data.content.includes("<figcaption"));

  await deleteDynamicPageAction(pageRes.data.id);
  assert.equal(fs.existsSync(diskA), false);
  console.log("  ✓ 4. Proteksi lintas modul NewsArticle <-> DynamicPage & DB roundtrip aman");
  passed++;

  // 5. DynamicPage draft cancel rollback & unknown save retention
  const imgC = await uploadInlineTemp(ctx.token, "cancel-c.png");
  const imgD = await uploadInlineTemp(ctx.token, "unknown-d.png");
  const diskC = path.join(ctx.tempRoot, "public", imgC.publicPath);
  const diskD = path.join(ctx.tempRoot, "public", imgD.publicPath);

  const cancelRes = await rollbackDraftInlineUploadsAction({
    uploads: [imgC],
    saveOutcome: "definite_failure",
  });
  assert.equal(cancelRes.deletedCount, 1);
  assert.equal(fs.existsSync(diskC), false);

  const unknownRes = await rollbackDraftInlineUploadsAction({
    uploads: [imgD],
    saveOutcome: "unknown",
  });
  assert.equal(unknownRes.deletedCount, 0);
  assert.equal(unknownRes.retainedCount, 1);
  assert.equal(fs.existsSync(diskD), true);
  console.log("  ✓ 5. Rollback batal draft & retensi aman saat status tidak pasti terjaga");
  passed++;

  // 6. SSR hydration safety, fullscreen toolbar button, no nested form, type="button"
  const ssrHtml = renderToString(React.createElement(RichTextEditor, { value: "<p>Konten SSR</p>" }));
  assert.ok(ssrHtml.includes("Mode Layar Penuh"));
  assert.ok(!ssrHtml.includes("<form"));
  assert.ok(!ssrHtml.includes('disabled="null"'));
  assert.ok(ssrHtml.includes('disabled=""'));

  const rteSource = fs.readFileSync(path.resolve(__dirname, "../components/admin/RichTextEditor.tsx"), "utf-8");
  const toolbarSource = fs.readFileSync(path.resolve(__dirname, "../components/admin/editor/EditorToolbar.tsx"), "utf-8");
  assert.ok(rteSource.includes("createPortal") && rteSource.includes("document.body.style.overflow"));
  assert.ok(rteSource.includes('"Escape"') && toolbarSource.includes("onToggleFullscreen"));
  console.log("  ✓ 6. Fullscreen portal, scroll-lock, Escape, toolbar grup, & SSR bebas nested form");
  passed++;

  // 7. Regresi Tahap 1 & 2 (tabel, checklist, indent, link + bold) tetap utuh bersama w-1/4
  const combinedHtml = sanitizeNewsHtml(
    `<p class="editor-indent-2"><a href="https://inkindo.org" target="_blank" rel="noopener noreferrer"><strong>Tautan</strong></a></p><table><thead><tr><th>Kolom</th></tr></thead><tbody><tr><td>Data</td></tr></tbody></table><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked"></label><div>Selesai</div></li></ul><figure class="my-6"><img src="${testSrc}" alt="Mix" class="block rounded-lg w-1/4 mx-auto"></figure>`
  );
  assert.ok(combinedHtml.includes("editor-indent-2"));
  assert.ok(combinedHtml.includes("<table>"));
  assert.ok(combinedHtml.includes('data-type="taskList"'));
  assert.ok(combinedHtml.includes("w-1/4"));
  console.log("  ✓ 7. Regresi Tahap 1 & 2 (link, tabel, checklist, indent) utuh bersama fitur gambar");
  passed++;

  return passed;
}
