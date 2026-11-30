import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { getSchema } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { Table, TableRow, TableHeader, TableCell, createTable } from "@tiptap/extension-table";
import { TaskList } from "@tiptap/extension-list/task-list";
import { TaskItem } from "@tiptap/extension-list/task-item";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { splitListItem, sinkListItem, liftListItem } from "@tiptap/pm/schema-list";
import {
  CellSelection,
  addRowAfter,
  deleteRow,
  addColumnAfter,
  deleteColumn,
  toggleHeader,
  mergeCells,
  splitCell,
  deleteTable,
} from "@tiptap/pm/tables";
import { RichTextEditor } from "../components/admin/RichTextEditor";
import { TablePopover } from "../components/admin/editor/TablePopover";
import { EditorBlockButtons } from "../components/admin/editor/EditorBlockButtons";
import {
  IndentExtension,
  clampIndentLevel,
  parseIndentFromElement,
} from "../components/admin/editor/IndentExtension";
import { sanitizeNewsHtml } from "../lib/security/content-sanitizer";

export function runTiptapPhase2UnitCases(
  test: (name: string, fn: () => void | Promise<void>) => Promise<void> | void
) {
  const schema = getSchema([
    StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, code: false, codeBlock: false }),
    Table.configure({ resizable: false, renderWrapper: false, cellMinWidth: 96 }),
    TableRow,
    TableHeader,
    TableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    IndentExtension,
  ]);

  test("1.1 Table ProseMirror commands support insert, add/delete row & col, header, merge/split, delete", () => {
    const tableNode = createTable(schema, 3, 3, true);
    let state = EditorState.create({ schema, doc: schema.nodes.doc.create(null, [tableNode]) });
    assert.strictEqual(state.doc.firstChild?.type.name, "table");
    assert.strictEqual(state.doc.firstChild?.childCount, 3);

    state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 4)));
    assert.ok(toggleHeader("row")(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.firstChild?.firstChild?.type.name, "tableCell");
    assert.ok(toggleHeader("row")(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.firstChild?.firstChild?.type.name, "tableHeader");
    assert.ok(toggleHeader("column")(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.child(1).firstChild?.type.name, "tableHeader");
    assert.ok(toggleHeader("column")(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.child(1).firstChild?.type.name, "tableCell");

    assert.ok(addRowAfter(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.childCount, 4);

    assert.ok(deleteRow(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.childCount, 3);

    state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 4)));
    assert.ok(addColumnAfter(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.firstChild?.childCount, 4);

    assert.ok(deleteColumn(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.firstChild?.childCount, 3);

    const row2 = state.doc.firstChild.child(1);
    const row2Start = 1 + state.doc.firstChild.firstChild.nodeSize + 1;
    const cell1Pos = row2Start;
    const cell2Pos = row2Start + row2.child(0).nodeSize;
    state = state.apply(state.tr.setSelection(CellSelection.create(state.doc, cell1Pos, cell2Pos)));
    assert.ok(mergeCells(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.child(1).firstChild?.attrs.colspan, 2);

    assert.ok(splitCell(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.child(1).childCount, 3);

    assert.ok(deleteTable(state, (tr) => { state = state.apply(tr); }));
    assert.strictEqual(state.doc.firstChild?.type.name, "paragraph");
  });

  test("1.2 Sanitizer preserves valid table HTML, colspan/rowspan, alignment and strips XSS/invalid spans", () => {
    const dirtyTable = [
      '<table style="min-width: 300px; position: fixed;" onclick="alert(1)">',
      '<colgroup><col style="min-width: 96px; color: red;"></colgroup>',
      '<tbody><tr><th colspan="2" style="text-align: center; background: red">Header</th>',
      '<th colspan="999">Over</th></tr>',
      '<tr><td onclick="evil()" style="text-align: right">Sel 1<script>alert(1)</script></td>',
      '<td rowspan="2">Sel 2</td><td>Sel 3</td></tr></tbody></table>',
    ].join("");
    const clean = sanitizeNewsHtml(dirtyTable);
    assert.ok(clean.includes("<table") && clean.includes("<tbody>"), "Table tags must remain");
    assert.ok(clean.includes('colspan="2"') && clean.includes('rowspan="2"'), "Safe spans remain");
    assert.ok(!clean.includes("999"), "Excessive colspan must be stripped");
    assert.ok(!clean.includes("onclick") && !clean.includes("<script") && !clean.includes("position: fixed"), "XSS stripped");
    assert.ok(clean.includes("text-align:center") || clean.includes("text-align: center"), "Cell align preserved");
  });

  test("1.3 TablePopover SSR & public CSS horizontal scroll rules exist without nested forms", () => {
    const html = renderToString(React.createElement(TablePopover, { editor: null, disabled: false }));
    assert.ok(!html.includes("<form") && html.includes('type="button"'), "TablePopover must avoid form and use type='button'");
    const popoverSrc = fs.readFileSync(path.resolve(process.cwd(), "components/admin/editor/TablePopover.tsx"), "utf-8");
    assert.ok(popoverSrc.includes("createPortal") && popoverSrc.includes('e.key === "Escape"'), "TablePopover uses portal + Escape");
    const globalsCss = fs.readFileSync(path.resolve(process.cwd(), "app/globals.css"), "utf-8");
    const tableBlock = globalsCss.match(/\.article-rich-content table\s*\{[\s\S]*?\}/)?.[0] || "";
    assert.ok(tableBlock.includes("overflow-x: auto") && tableBlock.includes("max-width: 100%"), "Public table scrolls safely");
  });

  test("2.1 Checklist TaskList/TaskItem schema & sanitizer force read-only checkbox on public output", () => {
    assert.ok(schema.nodes.taskList && schema.nodes.taskItem, "Schema must register taskList & taskItem");
    const dirtyChecklist = [
      '<ul data-type="taskList" onclick="alert(1)">',
      '<li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked="checked" autofocus onfocus="alert(1)"><span></span></label><p>Selesai</p></li>',
      '<li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><p>Belum</p></li>',
      '</ul>',
      '<input type="text" name="steal" autofocus />',
    ].join("");
    const clean = sanitizeNewsHtml(dirtyChecklist);
    assert.ok(clean.includes('data-type="taskList"'), "taskList preserved");
    assert.ok(clean.includes('data-checked="true"') && clean.includes('data-checked="false"'), "checked/unchecked preserved");
    assert.ok(clean.includes('disabled="disabled"'), "Public checkbox forced disabled");
    assert.ok(!clean.includes("autofocus") && !clean.includes("onfocus") && !clean.includes('name="steal"'), "Malicious inputs stripped");
    const bulletClean = sanitizeNewsHtml("<ul><li><p>Biasa</p></li></ul><ol><li><p>Angka</p></li></ol>");
    assert.ok(!bulletClean.includes("taskList") && bulletClean.includes("<ul>") && bulletClean.includes("<ol>"), "Normal lists unaffected");
  });

  test("3.1 IndentExtension clamps 0..4, parses/renders classes, and sanitizer rejects indent > 4", () => {
    assert.strictEqual(clampIndentLevel(-2), 0);
    assert.strictEqual(clampIndentLevel(2), 2);
    assert.strictEqual(clampIndentLevel(99), 4);
    const mockEl = { classList: { contains: (c: string) => c === "editor-indent-3" } } as unknown as HTMLElement;
    assert.strictEqual(parseIndentFromElement(mockEl), 3);

    const dirtyIndent = [
      '<p class="text-center editor-indent-2 editor-indent-99" style="margin-left: 500px">Teks</p>',
      '<ul class="editor-indent-4"><li><p>Item</p></li></ul>',
    ].join("");
    const clean = sanitizeNewsHtml(dirtyIndent);
    assert.ok(clean.includes('class="text-center editor-indent-2"'), "Valid align + indent preserved");
    assert.ok(clean.includes('class="editor-indent-4"'), "Max valid list indent preserved");
    assert.ok(!clean.includes("editor-indent-99") && !clean.includes("margin-left"), "Out-of-bounds indent & inline style stripped");
  });

  test("3.2 EditorBlockButtons & RichTextEditor SSR keep hydration stability without nested form", () => {
    const btnsHtml = renderToString(React.createElement(EditorBlockButtons, { editor: null, disabled: false }));
    assert.ok(btnsHtml.includes('aria-label="Daftar Checklist"'), "Checklist button present");
    assert.ok(btnsHtml.includes('aria-label="Kurangi Indentasi"') && btnsHtml.includes('aria-label="Tambah Indentasi"'), "Indent buttons present");
    assert.ok(btnsHtml.includes('disabled=""'), "Indent buttons disabled when editor unready");

    const editorHtml = renderToString(React.createElement(RichTextEditor, { value: "<p>Uji</p>" }));
    assert.ok(!editorHtml.includes("<form") && !editorHtml.includes('disabled="null"'), "No nested form or hydration attribute mismatch");
  });

  test("3.3 ProseMirror Checklist split/sink/lift & IndentExtension paragraph bounds 0..4", () => {
    const taskListNode = schema.nodes.taskList.create(null, [
      schema.nodes.taskItem.create({ checked: false }, schema.nodes.paragraph.create(null, schema.text("Satu"))),
      schema.nodes.taskItem.create({ checked: true }, schema.nodes.paragraph.create(null, schema.text("Dua"))),
    ]);
    let taskState = EditorState.create({ schema, doc: schema.nodes.doc.create(null, [taskListNode]) });
    const firstTaskSize = taskListNode.firstChild?.nodeSize ?? 0;
    const item2Pos = 1 + firstTaskSize + 2;
    taskState = taskState.apply(taskState.tr.setSelection(TextSelection.create(taskState.doc, item2Pos)));
    assert.ok(splitListItem(schema.nodes.taskItem)(taskState, (tr) => { taskState = taskState.apply(tr); }));
    assert.strictEqual(taskState.doc.firstChild?.childCount, 3);
    assert.ok(sinkListItem(schema.nodes.taskItem)(taskState, (tr) => { taskState = taskState.apply(tr); }));
    assert.strictEqual(taskState.doc.firstChild?.childCount, 2);
    assert.ok(liftListItem(schema.nodes.taskItem)(taskState, (tr) => { taskState = taskState.apply(tr); }));

    const paraDoc = schema.nodes.doc.create(null, [schema.nodes.paragraph.create(null, schema.text("Paragraf"))]);
    let pState = EditorState.create({ schema, doc: paraDoc });
    pState = pState.apply(pState.tr.setSelection(TextSelection.create(pState.doc, 2)));

    const addCommands = IndentExtension.config.addCommands as unknown as () => {
      increaseIndent: () => (props: { state: EditorState; tr: typeof pState.tr; dispatch?: (tr: typeof pState.tr) => void; editor: { can: () => { sinkListItem: () => boolean } }; commands: Record<string, () => boolean> }) => boolean;
      decreaseIndent: () => (props: { state: EditorState; tr: typeof pState.tr; dispatch?: (tr: typeof pState.tr) => void; editor: { can: () => { liftListItem: () => boolean } }; commands: Record<string, () => boolean> }) => boolean;
    };
    const cmds = addCommands();
    const fakeEditor = { can: () => ({ sinkListItem: () => false, liftListItem: () => false }) };

    assert.strictEqual(cmds.decreaseIndent()({ state: pState, tr: pState.tr, editor: fakeEditor, commands: {} }), false);
    for (let i = 1; i <= 4; i++) {
      const tr = pState.tr;
      const ok = cmds.increaseIndent()({
        state: pState,
        tr,
        dispatch: () => {},
        editor: fakeEditor,
        commands: {},
      });
      assert.strictEqual(ok, true);
      pState = pState.apply(tr);
      assert.strictEqual(pState.doc.firstChild?.attrs.indent, i);
    }
    assert.strictEqual(cmds.increaseIndent()({ state: pState, tr: pState.tr, editor: fakeEditor, commands: {} }), false);
    const decTr = pState.tr;
    assert.strictEqual(cmds.decreaseIndent()({
      state: pState,
      tr: decTr,
      dispatch: () => {},
      editor: fakeEditor,
      commands: {},
    }), true);
    pState = pState.apply(decTr);
    assert.strictEqual(pState.doc.firstChild?.attrs.indent, 3);
  });
}
