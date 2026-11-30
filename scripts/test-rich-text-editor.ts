import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { RichTextEditor } from "../components/admin/RichTextEditor";
import * as barrel from "../components/admin/index";
import { runSchemaAndSanitizerTests } from "./test-rich-text-editor-schema";

console.log("=== INKINDO BABEL: TIPTAP & TOOLBAR TEST SUITE ===\n");

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void | Promise<void>) {
  try {
    const res = fn();
    if (res instanceof Promise) {
      res.then(
        () => {
          console.log(`  ✓ [PASS] ${name}`);
          passed++;
        },
        (err) => {
          console.error(`  ✗ [FAIL] ${name}`);
          console.error(err);
          failed++;
        }
      );
      return;
    }
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err: unknown) {
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(err);
    failed++;
  }
}

// Run Groups 1 & 2 from schema helper
runSchemaAndSanitizerTests(test);

// Group 3: Editor Component Contract & Props Verification
test("3.1 Component source has type='button' on all toolbar buttons", () => {
  const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
  const content = fs.readFileSync(componentPath, "utf-8");
  const buttonTagMatches = content.match(/<button[\s\S]*?>/g) || [];
  assert.ok(buttonTagMatches.length > 0, "Buttons must be found in editor component");

  for (const tag of buttonTagMatches) {
    assert.ok(
      tag.includes('type="button"'),
      `Every button must explicitly have type="button" to prevent form submission: ${tag}`
    );
  }
});

test("3.2 Component source enforces onMouseDown preventDefault on toolbar buttons", () => {
  const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
  const content = fs.readFileSync(componentPath, "utf-8");
  assert.ok(
    content.includes("onMouseDown={(e) => e.preventDefault()}"),
    "ToolbarButton must prevent default on mouse down to preserve editor selection"
  );
});

test("3.3 Component source configures immediatelyRender: false for SSR/Next.js compatibility", () => {
  const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
  const content = fs.readFileSync(componentPath, "utf-8");
  assert.ok(
    content.includes("immediatelyRender: false"),
    "useEditor must configure immediatelyRender: false to prevent hydration mismatch"
  );
});

test("3.4 Component source implements controlled update with emitUpdate: false", () => {
  const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
  const content = fs.readFileSync(componentPath, "utf-8");
  assert.ok(
    content.includes("lastHtmlRef.current"),
    "Controlled update must track lastHtmlRef to distinguish parent resets from typing"
  );
  assert.ok(
    content.includes("emitUpdate: false"),
    "External setContent must specify { emitUpdate: false } to prevent infinite loops"
  );
});

test("3.5 Component source exports clean Barrel entry in components/admin/index.ts", () => {
  assert.ok(barrel.RichTextEditor, "RichTextEditor must be exported in components/admin/index.ts");
});

// Group 4: SSR & Hydration Stability Verification
test("4.1 Server rendering outputs stable boolean disabled attribute on toolbar buttons", () => {
  const html = renderToString(React.createElement(RichTextEditor, { value: "<p>Konten</p>" }));
  assert.ok(html.includes('disabled=""'), "SSR HTML must contain disabled='' on unmounted buttons");
  assert.ok(!html.includes("disabled=\"null\""), "SSR HTML must never contain disabled='null'");
  assert.ok(!html.includes("disabled=\"undefined\""), "SSR HTML must never contain disabled='undefined'");
});

test("4.2 Undo and Redo buttons render disabled on SSR", () => {
  const html = renderToString(React.createElement(RichTextEditor, { value: "<p>Konten</p>" }));
  assert.ok(
    /<button[^>]*disabled=""[^>]*title="Urungkan \(Ctrl\+Z\)"/.test(html) ||
      /<button[^>]*title="Urungkan \(Ctrl\+Z\)"[^>]*disabled=""/.test(html),
    "Undo button must have disabled attribute on SSR render"
  );
  assert.ok(
    /<button[^>]*disabled=""[^>]*title="Ulangi \(Ctrl\+Y\)"/.test(html) ||
      /<button[^>]*title="Ulangi \(Ctrl\+Y\)"[^>]*disabled=""/.test(html),
    "Redo button must have disabled attribute on SSR render"
  );
});

test("4.3 Component source enforces isMounted gate via useSyncExternalStore before evaluating undo/redo/ready", () => {
  const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
  const content = fs.readFileSync(componentPath, "utf-8");
  assert.ok(
    content.includes("useSyncExternalStore"),
    "RichTextEditor must use useSyncExternalStore to prevent hydration attribute divergence"
  );
  assert.ok(
    content.includes("const isEditorReady = Boolean(isMounted && editor);"),
    "isEditorReady must require isMounted before enabling toolbar actions"
  );
  assert.ok(
    content.includes("editor?.can().chain().undo().run()"),
    "Undo check must use chainable command check"
  );
  assert.ok(
    content.includes("editor?.can().chain().redo().run()"),
    "Redo check must use chainable command check"
  );
});

test("4.4 Component source strictly coerces disabled prop to boolean in ToolbarButton", () => {
  const componentPath = path.resolve(process.cwd(), "components/admin/RichTextEditor.tsx");
  const content = fs.readFileSync(componentPath, "utf-8");
  assert.ok(
    content.includes("const isDisabled = Boolean(disabled);"),
    "ToolbarButton must strictly coerce disabled to boolean"
  );
  assert.ok(
    content.includes("disabled={isDisabled}"),
    "ToolbarButton must pass strictly coerced isDisabled"
  );
});

test("4.5 Enclosing modal forms have autoComplete='off' to prevent browser form restoration", () => {
  const pageModalPath = path.resolve(process.cwd(), "components/admin/DynamicPageModal.tsx");
  const pageModalContent = fs.readFileSync(pageModalPath, "utf-8");
  assert.ok(
    pageModalContent.includes('autoComplete="off"'),
    "DynamicPageModal form must have autoComplete='off'"
  );

  const newsModalPath = path.resolve(process.cwd(), "components/admin/NewsManagementClient.tsx");
  const newsModalContent = fs.readFileSync(newsModalPath, "utf-8");
  assert.ok(
    newsModalContent.includes('autoComplete="off"'),
    "NewsManagementClient form must have autoComplete='off'"
  );
});

console.log(`\n========================================`);
console.log(`TEST RESULTS: ${passed} passed, ${failed} failed`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
}
