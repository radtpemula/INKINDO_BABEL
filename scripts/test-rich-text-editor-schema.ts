import assert from "node:assert";
import { StarterKit } from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extension-placeholder";
import { CustomTextAlign } from "../components/admin/RichTextEditor";
import { sanitizeNewsHtml, ALLOWED_RICH_TEXT_CLASSES } from "../lib/security/content-sanitizer";

export function runSchemaAndSanitizerTests(test: (name: string, fn: () => void) => void): void {
  // Group 1: Extension configuration & schema verification
  test("1.1 CustomTextAlign has correct extension name and attributes", () => {
    assert.strictEqual(CustomTextAlign.name, "textAlign");
    const extension = CustomTextAlign.configure({
      types: ["heading", "paragraph", "blockquote"],
      alignments: ["left", "center", "right"],
    });
    assert.ok(extension, "CustomTextAlign should configure cleanly");
    assert.deepStrictEqual(extension.options.types, ["heading", "paragraph", "blockquote"]);
    assert.deepStrictEqual(extension.options.alignments, ["left", "center", "right"]);
  });

  test("1.2 CustomTextAlign renderHTML produces class-based alignment", () => {
    const extension = CustomTextAlign.configure({
      types: ["heading", "paragraph", "blockquote"],
      alignments: ["left", "center", "right"],
    });
    const addGlobalAttrs = extension.config.addGlobalAttributes as unknown as (this: typeof extension) => Array<{
      types: string[];
      attributes: Record<string, { renderHTML?: (attrs: Record<string, unknown>) => Record<string, unknown>; parseHTML?: (el: HTMLElement) => unknown }>;
    }>;
    const globalAttrs = addGlobalAttrs?.call(extension);
    assert.ok(Array.isArray(globalAttrs), "Global attributes should be an array");
    const textAlignAttr = globalAttrs[0]?.attributes?.textAlign;
    assert.ok(textAlignAttr && textAlignAttr.renderHTML, "textAlign attribute and renderHTML must exist");

    assert.deepStrictEqual(textAlignAttr.renderHTML({ textAlign: "center" }), { class: "text-center" });
    assert.deepStrictEqual(textAlignAttr.renderHTML({ textAlign: "right" }), { class: "text-right" });
    assert.deepStrictEqual(textAlignAttr.renderHTML({ textAlign: "left" }), { class: "text-left" });
    assert.deepStrictEqual(textAlignAttr.renderHTML({ textAlign: "justify" }), {});
    assert.deepStrictEqual(textAlignAttr.renderHTML({}), {});
  });

  test("1.3 CustomTextAlign parseHTML recognizes Tailwind alignment classes", () => {
    const extension = CustomTextAlign.configure({
      types: ["heading", "paragraph", "blockquote"],
      alignments: ["left", "center", "right"],
    });
    const addGlobalAttrs = extension.config.addGlobalAttributes as unknown as (this: typeof extension) => Array<{
      types: string[];
      attributes: Record<string, { renderHTML?: (attrs: Record<string, unknown>) => Record<string, unknown>; parseHTML?: (el: HTMLElement) => unknown }>;
    }>;
    const globalAttrs = addGlobalAttrs?.call(extension);
    const textAlignAttr = globalAttrs?.[0]?.attributes?.textAlign;
    assert.ok(textAlignAttr && textAlignAttr.parseHTML, "textAlign attribute and parseHTML must exist");

    const mockCenter = { classList: { contains: (cls: string) => cls === "text-center" }, style: {} } as unknown as HTMLElement;
    assert.strictEqual(textAlignAttr.parseHTML(mockCenter), "center");

    const mockRight = { classList: { contains: (cls: string) => cls === "text-right" }, style: {} } as unknown as HTMLElement;
    assert.strictEqual(textAlignAttr.parseHTML(mockRight), "right");
  });

  test("1.4 StarterKit in v3 configures heading levels 2 and 3 without duplicating link or underline", () => {
    const kit = StarterKit.configure({
      heading: { levels: [2, 3] },
      code: false,
      codeBlock: false,
      horizontalRule: false,
      link: { openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } },
    });
    assert.ok(kit, "StarterKit configures cleanly");
    assert.strictEqual(kit.name, "starterKit");
  });

  test("1.5 Placeholder extension configures cleanly", () => {
    const placeholder = Placeholder.configure({ placeholder: "Tulis isi berita...", emptyEditorClass: "is-editor-empty" });
    assert.ok(placeholder, "Placeholder configures cleanly");
    assert.strictEqual(placeholder.name, "placeholder");
  });

  // Group 2: Sanitizer Whitelist Compatibility for all Editor Outputs
  test("2.1 Sanitizer preserves standard paragraph and basic formatting", () => {
    const html = "<p>Paragraf dengan <strong>tebal</strong>, <em>miring</em>, <u>garis bawah</u>, dan <s>coret</s>.</p>";
    assert.strictEqual(sanitizeNewsHtml(html), html);
  });

  test("2.2 Sanitizer preserves Heading 2 and Heading 3", () => {
    const html = "<h2>Judul Berita Utama</h2><p>Paragraf</p><h3>Subjudul Berita</h3>";
    assert.strictEqual(sanitizeNewsHtml(html), html);
  });

  test("2.3 Sanitizer preserves bullet and numbered lists", () => {
    const html = "<ul><li><p>Poin pertama</p></li><li><p>Poin kedua</p></li></ul><ol><li><p>Langkah satu</p></li><li><p>Langkah dua</p></li></ol>";
    assert.strictEqual(sanitizeNewsHtml(html), html);
  });

  test("2.4 Sanitizer preserves blockquotes", () => {
    const html = "<blockquote><p>Kutipan resmi dari Ketua INKINDO BABEL.</p></blockquote>";
    assert.strictEqual(sanitizeNewsHtml(html), html);
  });

  test("2.5 Sanitizer preserves alignment classes from CustomTextAlign on p, h2, h3, blockquote", () => {
    const sampleP = '<p class="text-center">Tengah</p><p class="text-right">Kanan</p><p class="text-left">Kiri</p>';
    assert.strictEqual(sanitizeNewsHtml(sampleP), sampleP);

    const sampleH2 = '<h2 class="text-center">Judul Tengah</h2><h2 class="text-right">Judul Kanan</h2>';
    assert.strictEqual(sanitizeNewsHtml(sampleH2), sampleH2);

    const sampleH3 = '<h3 class="text-center">Subjudul Tengah</h3><h3 class="text-right">Subjudul Kanan</h3>';
    assert.strictEqual(sanitizeNewsHtml(sampleH3), sampleH3);

    const sampleBlockquote = '<blockquote class="text-center"><p>Kutipan Tengah</p></blockquote>';
    assert.strictEqual(sanitizeNewsHtml(sampleBlockquote), sampleBlockquote);
  });

  test("2.6 Sanitizer preserves links with safe target and rel", () => {
    const html = '<p><a href="https://inkindo-babel.org/agenda" rel="noopener noreferrer" target="_blank">Tautan Resmi</a></p>';
    assert.strictEqual(sanitizeNewsHtml(html), html);
  });

  test("2.7 Sanitizer automatically strips disallowed tags (script, style, code, pre) if pasted into editor", () => {
    const malicious = '<p>Aman</p><script>alert("xss")</script><pre><code>console.log()</code></pre>';
    const cleaned = sanitizeNewsHtml(malicious);
    assert.ok(!cleaned.includes("<script"), "Script tag must be stripped");
    assert.ok(!cleaned.includes("<pre"), "Pre tag must be stripped");
    assert.ok(!cleaned.includes("<code"), "Code tag must be stripped");
    assert.ok(cleaned.includes("<p>Aman</p>"), "Legitimate text must remain");
  });

  test("2.8 Sanitizer strips unapproved inline styles while keeping approved alignment classes", () => {
    const styled = '<p style="color: red; font-size: 50px;" class="text-center">Teks</p>';
    assert.strictEqual(sanitizeNewsHtml(styled), '<p class="text-center">Teks</p>');
  });

  test("2.9 Allowed alignment classes in sanitizer match CustomTextAlign alignments", () => {
    const allowedPClasses = ALLOWED_RICH_TEXT_CLASSES.p || [];
    assert.ok(allowedPClasses.includes("text-left"), "text-left must be allowed on p");
    assert.ok(allowedPClasses.includes("text-center"), "text-center must be allowed on p");
    assert.ok(allowedPClasses.includes("text-right"), "text-right must be allowed on p");

    const allowedH2Classes = ALLOWED_RICH_TEXT_CLASSES.h2 || [];
    assert.ok(allowedH2Classes.includes("text-left"), "text-left must be allowed on h2");
    assert.ok(allowedH2Classes.includes("text-center"), "text-center must be allowed on h2");
    assert.ok(allowedH2Classes.includes("text-right"), "text-right must be allowed on h2");
  });
}
