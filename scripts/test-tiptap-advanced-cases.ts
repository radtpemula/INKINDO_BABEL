import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { RichTextEditor } from "../components/admin/RichTextEditor";
import { LinkModal, validateSafeUrl } from "../components/admin/editor/LinkModal";
import { ColorHighlightPicker } from "../components/admin/editor/ColorHighlightPicker";
import { computePopoverPosition } from "../components/admin/editor/color-picker-position";
import { EDITOR_HIGHLIGHT_COLORS } from "../components/admin/editor/editor-constants";
import { sanitizeNewsHtml } from "../lib/security/content-sanitizer";

export function runTiptapAdvancedCases(test: (name: string, fn: () => void | Promise<void>) => void) {
  // 1. Link Validation & Security
  test("1.1 validateSafeUrl permits valid HTTP, HTTPS, internal, and anchor URLs", () => {
    assert.strictEqual(validateSafeUrl("https://example.com/berita").isValid, true);
    assert.strictEqual(validateSafeUrl("http://example.com").isValid, true);
    assert.strictEqual(validateSafeUrl("/tentang-kami/profil").isValid, true);
    assert.strictEqual(validateSafeUrl("#section-kontak").isValid, true);
    assert.strictEqual(validateSafeUrl("mailto:sekretariat@inkindo-babel.org").isValid, true);
    assert.strictEqual(validateSafeUrl("www.inkindo.org").normalizedUrl, "https://www.inkindo.org");
  });

  test("1.2 validateSafeUrl rejects dangerous XSS schemes (javascript, data, vbscript)", () => {
    assert.strictEqual(validateSafeUrl("javascript:alert(1)").isValid, false);
    assert.strictEqual(validateSafeUrl("JAVASCRIPT:void(0)").isValid, false);
    assert.strictEqual(validateSafeUrl("data:text/html,<script>alert(1)</script>").isValid, false);
    assert.strictEqual(validateSafeUrl("vbscript:msgbox(1)").isValid, false);
    assert.strictEqual(validateSafeUrl("   ").isValid, false);
  });

  test("1.3 Sanitizer rejects and cleans dangerous link hrefs", () => {
    const raw = '<p><a href="javascript:alert(1)">Klik Disini</a></p>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(!clean.includes("javascript:"), "Sanitizer must remove javascript: href");
  });

  test("1.4 Sanitizer preserves safe internal and external links with rel and target", () => {
    const raw = '<p><a href="https://example.com" target="_blank">Luar</a> dan <a href="/profil">Lokal</a></p>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(clean.includes('href="https://example.com"'), "External href must be preserved");
    assert.ok(clean.includes('target="_blank"'), "target='_blank' must be preserved");
    assert.ok(clean.includes('rel="noopener noreferrer"'), "rel='noopener noreferrer' must be enforced on external links");
    assert.ok(clean.includes('href="/profil"'), "Internal href must be preserved");
  });

  // 2. Bold + Link Protection
  test("2.1 Sanitizer preserves both Bold and Link when combined", () => {
    const raw1 = '<p><a href="https://example.com"><strong>Teks Tebal Tertaut</strong></a></p>';
    const clean1 = sanitizeNewsHtml(raw1);
    assert.ok(clean1.includes("href="), "Link must be preserved");
    assert.ok(clean1.includes("<strong>Teks Tebal Tertaut</strong>"), "Strong must be preserved inside link");

    const raw2 = '<p><strong><a href="https://example.com">Teks Tebal Tertaut 2</a></strong></p>';
    const clean2 = sanitizeNewsHtml(raw2);
    assert.ok(clean2.includes("href="), "Link must be preserved inside strong");
    assert.ok(clean2.includes("<strong>"), "Strong must be preserved around link");
  });

  test("2.2 CSS enforces color inheritance for bold links in editor and public styles", () => {
    const globalsCssPath = path.resolve(process.cwd(), "app/globals.css");
    const globalsCss = fs.readFileSync(globalsCssPath, "utf-8");
    assert.ok(
      globalsCss.includes(".article-rich-content a strong") && globalsCss.includes("color: inherit"),
      "globals.css must ensure .article-rich-content a strong has color: inherit"
    );

    const scopedCssPath = path.resolve(process.cwd(), "components/admin/editor/editor-styles.ts");
    const scopedCss = fs.readFileSync(scopedCssPath, "utf-8");
    assert.ok(
      scopedCss.includes(".tiptap a strong") && scopedCss.includes("color: inherit"),
      "editor-styles.ts must ensure .tiptap a strong has color: inherit"
    );
  });

  // 3. Headings H1 - H4
  test("3.1 Sanitizer preserves H1, H2, H3, and H4 headings", () => {
    const raw = '<h1>Judul 1</h1><h2>Judul 2</h2><h3>Judul 3</h3><h4>Judul 4</h4>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(clean.includes("<h1>Judul 1</h1>"), "H1 must be preserved");
    assert.ok(clean.includes("<h2>Judul 2</h2>"), "H2 must be preserved");
    assert.ok(clean.includes("<h3>Judul 3</h3>"), "H3 must be preserved");
    assert.ok(clean.includes("<h4>Judul 4</h4>"), "H4 must be preserved");
  });

  // 4. Subscript, Superscript, Horizontal Rule
  test("4.1 Sanitizer preserves sub, sup, and hr tags", () => {
    const raw = '<p>H<sub>2</sub>O dan E=mc<sup>2</sup></p><hr class="my-6">';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(clean.includes("<sub>2</sub>"), "Subscript must be preserved");
    assert.ok(clean.includes("<sup>2</sup>"), "Superscript must be preserved");
    assert.ok(clean.includes("<hr"), "Horizontal rule must be preserved");
  });

  // 5. Text Color, Highlight, Font Family, Font Size
  test("5.1 Sanitizer preserves approved inline text styles (color, font-family, font-size)", () => {
    const raw = '<p><span style="color: #D97706; font-size: 18px; font-family: Georgia, serif">Teks Bergaya</span></p>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(clean.includes("color:#D97706") || clean.includes("color: #D97706"), "Approved color must be preserved");
    assert.ok(clean.includes("font-size:18px") || clean.includes("font-size: 18px"), "Approved font-size must be preserved");
    assert.ok(clean.includes("font-family:Georgia") || clean.includes("font-family: Georgia"), "Approved font-family must be preserved");
  });

  test("5.2 Sanitizer preserves text highlight marks with safe background colors", () => {
    const raw = '<p><mark data-color="#FEF08A" style="background-color: #FEF08A">Teks Stabilo</mark></p>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(clean.includes("<mark"), "Mark tag must be preserved");
    assert.ok(clean.includes("background-color"), "Highlight background-color must be preserved");
  });

  test("5.3 Sanitizer rejects unapproved or dangerous CSS properties in style attribute", () => {
    const raw = '<p><span style="position: fixed; top: 0; background-image: url(javascript:alert(1)); z-index: 99999">Hacked</span></p>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(!clean.includes("position: fixed"), "Dangerous position: fixed must be stripped");
    assert.ok(!clean.includes("background-image"), "background-image must be stripped");
    assert.ok(!clean.includes("javascript:"), "javascript must be stripped");
  });

  // 6. Text Alignment & Justify
  test("6.1 Sanitizer preserves text-justify alongside left, center, right", () => {
    const raw = '<p class="text-justify">Paragraf rata kiri dan kanan secara merata.</p>';
    const clean = sanitizeNewsHtml(raw);
    assert.ok(clean.includes('class="text-justify"'), "text-justify class must be preserved");
  });

  // 7. SSR & Hydration Stability
  test("7.1 RichTextEditor server render outputs stable boolean disabled attributes on buttons", () => {
    const html = renderToString(React.createElement(RichTextEditor, { value: "<p>Konten</p>" }));
    assert.ok(html.includes('disabled=""'), "SSR HTML must contain disabled='' on unmounted buttons");
    assert.ok(!html.includes("disabled=\"null\""), "SSR HTML must never contain disabled='null'");
    assert.ok(!html.includes("disabled=\"undefined\""), "SSR HTML must never contain disabled='undefined'");
    assert.ok(/title="Urungkan \(Ctrl\+Z\)"/.test(html), "Undo button must render in toolbar");
    assert.ok(/title="Sisipkan\/Ubah Tautan \(Link\)"/.test(html), "Link button must render in toolbar");
  });

  test("7.2 RichTextEditor component integrates all required MIT Tiptap extensions", () => {
    const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
    const content = fs.readFileSync(componentPath, "utf-8");
    assert.ok(content.includes("TextStyle"), "Must include TextStyle");
    assert.ok(content.includes("Color"), "Must include Color");
    assert.ok(content.includes("Highlight"), "Must include Highlight");
    assert.ok(content.includes("FontFamily"), "Must include FontFamily");
    assert.ok(content.includes("FontSize"), "Must include FontSize");
    assert.ok(content.includes("Subscript"), "Must include Subscript");
    assert.ok(content.includes("Superscript"), "Must include Superscript");
    assert.ok(content.includes("CharacterCount"), "Must include CharacterCount");
    assert.ok(content.includes("LinkModal"), "Must include LinkModal");
    assert.ok(content.includes("EditorToolbar"), "Must include EditorToolbar");
  });

  test("8.1 LinkModal renders as a dialog container without any HTML form element", () => {
    const html = renderToString(
      React.createElement(LinkModal, {
        isOpen: true,
        hasSelection: false,
        isEditingExisting: false,
        onClose: () => {},
        onApply: () => {},
      })
    );
    assert.ok(html.includes('role="dialog"'), "LinkModal must render with role='dialog'");
    assert.ok(!html.includes("<form"), "LinkModal must never render an HTML <form> element");
    assert.ok(!html.includes("</form>"), "LinkModal must never contain a </form> closing tag");
  });

  test("8.2 All buttons in LinkModal have type='button' and never type='submit'", () => {
    const html = renderToString(
      React.createElement(LinkModal, {
        isOpen: true,
        hasSelection: true,
        isEditingExisting: true,
        initialUrl: "https://example.com",
        onClose: () => {},
        onApply: () => {},
        onRemove: () => {},
      })
    );
    assert.ok(!html.includes('type="submit"'), "LinkModal must never have any button with type='submit'");
    const buttonMatches = html.match(/<button\b[^>]*>/g) || [];
    assert.ok(buttonMatches.length >= 3, "LinkModal must render interactive buttons");
    for (const btn of buttonMatches) {
      assert.ok(btn.includes('type="button"'), `Every button must explicitly have type="button", found: ${btn}`);
    }
  });

  test("8.3 Source code of LinkModal implements Enter and Escape key propagation stoppage", () => {
    const modalPath = path.resolve(process.cwd(), "components/admin/editor/LinkModal.tsx");
    const source = fs.readFileSync(modalPath, "utf-8");
    assert.ok(!source.includes("<form"), "LinkModal source must not contain <form");
    assert.ok(source.includes("handleInputKeyDown"), "Must have handleInputKeyDown");
    assert.ok(source.includes("e.stopPropagation()"), "Must stop propagation to prevent parent form submit");
    assert.ok(source.includes('type="button"'), "Must use type='button'");
  });

  test("9.1 computePopoverPosition prevents horizontal and bottom viewport overflow", () => {
    const mobileRight = computePopoverPosition({ left: 310, top: 120, bottom: 150 }, 324, 195, 375, 812);
    assert.ok(mobileRight.left >= 8, "Popover left must stay >= 8px");
    assert.ok(mobileRight.left + 324 <= 375 - 8, "Popover must not overflow mobile 375px right edge");
    assert.strictEqual(mobileRight.top, 156, "Popover renders below trigger when space available");

    const nearBottom = computePopoverPosition({ left: 20, top: 680, bottom: 710 }, 324, 195, 1280, 760);
    assert.ok(nearBottom.top < 680, "Popover must flip above trigger near viewport bottom");
    assert.ok(nearBottom.top >= 8, "Flipped popover must stay inside viewport top");
  });

  test("9.2 ColorHighlightPicker provides full labels, no truncate, portal, and Escape support", () => {
    const ssrHtml = renderToString(
      React.createElement(ColorHighlightPicker, {
        onSetTextColor: () => {},
        onResetTextColor: () => {},
        onSetHighlightColor: () => {},
        onResetHighlightColor: () => {},
      })
    );
    assert.ok(ssrHtml.includes('aria-label="Pilih Warna Stabilo (Highlight)"'), "Highlight trigger must render");
    assert.ok(ssrHtml.includes('aria-expanded="false"'), "SSR render must default aria-expanded='false'");

    const labels = EDITOR_HIGHLIGHT_COLORS.map((c) => c.label.replace(" Stabilo", ""));
    assert.deepStrictEqual(labels, ["Kuning", "Hijau", "Biru", "Oranye", "Pink", "Ungu"]);

    const pickerSrc = fs.readFileSync(
      path.resolve(process.cwd(), "components/admin/editor/ColorHighlightPicker.tsx"),
      "utf-8"
    );
    assert.ok(!pickerSrc.includes("truncate"), "Stabilo labels must never use truncate");
    assert.ok(pickerSrc.includes("whitespace-nowrap"), "Stabilo labels must keep whitespace-nowrap");
    assert.ok(pickerSrc.includes("createPortal"), "ColorHighlightPicker must portal popover out of overflow containers");
    assert.ok(pickerSrc.includes("Hapus Stabilo"), "Hapus Stabilo button must be present");
    assert.ok(pickerSrc.includes('e.key === "Escape"'), "Popover must close on Escape");
  });

  test("9.3 Public rich content links remove permanent underline and show underline on hover/focus-visible", () => {
    const globalsCss = fs.readFileSync(path.resolve(process.cwd(), "app/globals.css"), "utf-8");
    const linkBlockMatch = globalsCss.match(/\.article-rich-content a\s*\{[\s\S]*?\}/);
    assert.ok(linkBlockMatch, ".article-rich-content a block must exist");
    assert.ok(linkBlockMatch[0].includes("text-decoration: none"), "Normal public link must have text-decoration: none");
    assert.ok(linkBlockMatch[0].includes("cursor: pointer"), "Public link must keep cursor: pointer");

    const hoverMatch = globalsCss.match(/\.article-rich-content a:hover\s*\{[\s\S]*?\}/);
    assert.ok(hoverMatch?.[0].includes("text-decoration: underline"), "Hover state must display underline");

    const focusMatch = globalsCss.match(/\.article-rich-content a:focus-visible\s*\{[\s\S]*?\}/);
    assert.ok(focusMatch?.[0].includes("text-decoration: underline"), "focus-visible must display underline");
    assert.ok(focusMatch?.[0].includes("outline:"), "focus-visible must have visible outline");
  });
}
