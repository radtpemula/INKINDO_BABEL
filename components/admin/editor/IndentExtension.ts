import { Extension } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";

export const MIN_INDENT_LEVEL = 0;
export const MAX_INDENT_LEVEL = 4;
export const INDENT_CLASS_PREFIX = "editor-indent-";

const INDENTABLE_BLOCK_TYPES = new Set(["paragraph", "heading", "blockquote"]);
const LIST_WRAPPER_TYPES = new Set(["bulletList", "orderedList", "taskList"]);
const LIST_ITEM_TYPES = new Set(["listItem", "taskItem"]);

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      increaseIndent: () => ReturnType;
      decreaseIndent: () => ReturnType;
    };
  }
}

export function clampIndentLevel(value: unknown): number {
  const num = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(num) || Number.isNaN(num)) return MIN_INDENT_LEVEL;
  return Math.max(MIN_INDENT_LEVEL, Math.min(MAX_INDENT_LEVEL, Math.trunc(num)));
}

export function parseIndentFromElement(element: HTMLElement): number {
  for (let level = MAX_INDENT_LEVEL; level >= 1; level--) {
    if (element.classList?.contains(`${INDENT_CLASS_PREFIX}${level}`)) {
      return level;
    }
  }
  return MIN_INDENT_LEVEL;
}

interface ListContext {
  readonly itemTypeName: "listItem" | "taskItem";
  readonly listDepth: number;
  readonly outerListPos: number;
  readonly outerListNode: ProseMirrorNode;
}

function getActiveListContext(state: EditorState): ListContext | null {
  const { $from } = state.selection;
  let itemTypeName: "listItem" | "taskItem" | null = null;
  let listDepth = 0;
  let outerListPos = -1;
  let outerListNode: ProseMirrorNode | null = null;

  for (let d = $from.depth; d >= 1; d--) {
    const node = $from.node(d);
    if (!itemTypeName && LIST_ITEM_TYPES.has(node.type.name)) {
      itemTypeName = node.type.name as "listItem" | "taskItem";
    }
    if (LIST_WRAPPER_TYPES.has(node.type.name)) {
      listDepth += 1;
      outerListPos = $from.before(d);
      outerListNode = node;
    }
  }

  if (!itemTypeName || !outerListNode || outerListPos < 0) return null;
  return { itemTypeName, listDepth, outerListPos, outerListNode };
}

function collectBlockTargets(state: EditorState): Array<{ pos: number; node: ProseMirrorNode }> {
  const { from, to } = state.selection;
  const targets = new Map<number, ProseMirrorNode>();

  state.doc.nodesBetween(from, to, (node, pos) => {
    if (INDENTABLE_BLOCK_TYPES.has(node.type.name)) {
      targets.set(pos, node);
      return node.type.name === "blockquote";
    }
    return true;
  });

  if (targets.size === 0) {
    const { $from } = state.selection;
    for (let d = $from.depth; d >= 1; d--) {
      const node = $from.node(d);
      if (INDENTABLE_BLOCK_TYPES.has(node.type.name)) {
        targets.set($from.before(d), node);
        break;
      }
    }
  }

  return Array.from(targets.entries()).map(([pos, node]) => ({ pos, node }));
}

export const IndentExtension = Extension.create({
  name: "indent",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "blockquote", "bulletList", "orderedList", "taskList"],
        attributes: {
          indent: {
            default: MIN_INDENT_LEVEL,
            parseHTML: (element) => parseIndentFromElement(element),
            renderHTML: (attributes) => {
              const level = clampIndentLevel(attributes.indent);
              if (level <= MIN_INDENT_LEVEL) return {};
              return { class: `${INDENT_CLASS_PREFIX}${level}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      increaseIndent:
        () =>
        ({ state, tr, dispatch, editor, commands }) => {
          const listCtx = getActiveListContext(state);
          if (listCtx) {
            const outerIndent = clampIndentLevel(listCtx.outerListNode.attrs.indent);
            const totalDepth = outerIndent + listCtx.listDepth;
            if (totalDepth >= MAX_INDENT_LEVEL) return false;

            if (editor.can().sinkListItem(listCtx.itemTypeName)) {
              return commands.sinkListItem(listCtx.itemTypeName);
            }

            if (listCtx.listDepth === 1 && outerIndent < MAX_INDENT_LEVEL) {
              if (dispatch) {
                tr.setNodeMarkup(listCtx.outerListPos, undefined, {
                  ...listCtx.outerListNode.attrs,
                  indent: outerIndent + 1,
                });
              }
              return true;
            }
            return false;
          }

          const targets = collectBlockTargets(state);
          let changed = false;
          for (const { pos, node } of targets) {
            const current = clampIndentLevel(node.attrs.indent);
            if (current < MAX_INDENT_LEVEL) {
              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: current + 1 });
              }
              changed = true;
            }
          }
          return changed;
        },

      decreaseIndent:
        () =>
        ({ state, tr, dispatch, editor, commands }) => {
          const listCtx = getActiveListContext(state);
          if (listCtx) {
            if (listCtx.listDepth > 1 && editor.can().liftListItem(listCtx.itemTypeName)) {
              return commands.liftListItem(listCtx.itemTypeName);
            }
            const outerIndent = clampIndentLevel(listCtx.outerListNode.attrs.indent);
            if (outerIndent > MIN_INDENT_LEVEL) {
              if (dispatch) {
                tr.setNodeMarkup(listCtx.outerListPos, undefined, {
                  ...listCtx.outerListNode.attrs,
                  indent: outerIndent - 1,
                });
              }
              return true;
            }
            return false;
          }

          const targets = collectBlockTargets(state);
          let changed = false;
          for (const { pos, node } of targets) {
            const current = clampIndentLevel(node.attrs.indent);
            if (current > MIN_INDENT_LEVEL) {
              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: current - 1 });
              }
              changed = true;
            }
          }
          return changed;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-]": () => this.editor.commands.increaseIndent(),
      "Mod-[": () => this.editor.commands.decreaseIndent(),
    };
  },
});
