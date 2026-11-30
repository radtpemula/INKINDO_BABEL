import sanitizeHtml from "sanitize-html";
import { isValidNewsUploadImagePath } from "./image-path";

export const INDENT_CLASSES = [
  "editor-indent-1",
  "editor-indent-2",
  "editor-indent-3",
  "editor-indent-4",
] as const;

export const ALLOWED_RICH_TEXT_TAGS = [
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "strong",
  "em",
  "u",
  "s",
  "sub",
  "sup",
  "mark",
  "span",
  "hr",
  "ul",
  "ol",
  "li",
  "label",
  "input",
  "blockquote",
  "a",
  "img",
  "figure",
  "figcaption",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
  "caption",
] as const;

const BLOCK_ALIGN_CLASSES = ["text-left", "text-center", "text-right", "text-justify"];

export const ALLOWED_RICH_TEXT_CLASSES: Record<string, string[]> = {
  p: [...BLOCK_ALIGN_CLASSES, ...INDENT_CLASSES],
  h1: [...BLOCK_ALIGN_CLASSES, ...INDENT_CLASSES],
  h2: [...BLOCK_ALIGN_CLASSES, ...INDENT_CLASSES],
  h3: [...BLOCK_ALIGN_CLASSES, ...INDENT_CLASSES],
  h4: [...BLOCK_ALIGN_CLASSES, ...INDENT_CLASSES],
  blockquote: [...BLOCK_ALIGN_CLASSES, ...INDENT_CLASSES],
  hr: ["my-6", "border-t", "border-slate-200", "border-slate-300"],
  img: [
    "w-full",
    "w-3/4",
    "w-1/2",
    "w-1/4",
    "mx-auto",
    "ml-auto",
    "block",
    "rounded-lg",
    "rounded-xl",
    "shadow-xs",
    "shadow-sm",
    "border",
    "border-slate-200",
  ],
  figure: ["my-6", "mx-auto", "text-center", "w-full", "max-w-2xl", "max-w-3xl"],
  figcaption: ["text-xs", "text-slate-500", "italic", "mt-2", "text-center"],
  ul: ["list-disc", "list-inside", "my-4", "space-y-1", ...INDENT_CLASSES],
  ol: ["list-decimal", "list-inside", "my-4", "space-y-1", ...INDENT_CLASSES],
};

function sanitizeTableCellAttribs(
  tagName: string,
  attribs: sanitizeHtml.Attributes
): sanitizeHtml.Tag {
  const safeAttribs: Record<string, string> = {};
  if (attribs.style) {
    safeAttribs.style = attribs.style;
  }
  const colspan = Number.parseInt(attribs.colspan ?? "", 10);
  if (Number.isInteger(colspan) && colspan > 1 && colspan <= 20) {
    safeAttribs.colspan = String(colspan);
  }
  const rowspan = Number.parseInt(attribs.rowspan ?? "", 10);
  if (Number.isInteger(rowspan) && rowspan > 1 && rowspan <= 50) {
    safeAttribs.rowspan = String(rowspan);
  }
  return { tagName, attribs: safeAttribs };
}

export const SANITIZER_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [...ALLOWED_RICH_TEXT_TAGS],
  allowedAttributes: {
    a: ["href", "target", "rel", "title", "class"],
    img: ["src", "alt", "title", "class"],
    p: ["class"],
    h1: ["class"],
    h2: ["class"],
    h3: ["class"],
    h4: ["class"],
    blockquote: ["class"],
    hr: ["class"],
    span: ["style", "class"],
    mark: ["data-color", "style", "class"],
    sub: [],
    sup: [],
    figure: ["class"],
    figcaption: ["class"],
    ul: ["class", "data-type"],
    ol: ["class"],
    li: ["class", "data-type", "data-checked"],
    label: [],
    input: ["type", "checked", "disabled"],
    table: ["style", "class"],
    thead: [],
    tbody: [],
    tfoot: [],
    tr: [],
    th: ["colspan", "rowspan", "style", "class"],
    td: ["colspan", "rowspan", "style", "class"],
    colgroup: [],
    col: ["style"],
    caption: [],
  },
  allowedStyles: {
    table: { width: [/^\d{1,4}px$/], "min-width": [/^\d{1,4}px$/] },
    col: { width: [/^\d{1,4}px$/], "min-width": [/^\d{1,4}px$/] },
    th: { "text-align": [/^(?:left|center|right|justify)$/] },
    td: { "text-align": [/^(?:left|center|right|justify)$/] },
    span: {
      color: [
        /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,
        /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
        /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*(?:0|1|0?\.\d+)\s*\)$/,
      ],
      "font-family": [/^[a-zA-Z0-9\s,\-\'\"]+$/],
      "font-size": [/^(?:1[0-9]|2[0-9]|3[0-6])px$/],
    },
    mark: {
      "background-color": [
        /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,
        /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
        /^transparent$/,
      ],
      color: [/^inherit$/, /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/],
    },
  },
  allowedClasses: ALLOWED_RICH_TEXT_CLASSES,
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { a: ["http", "https", "mailto", "tel"], img: [] },
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  exclusiveFilter: (frame) => {
    if (frame.tag === "img") return !isValidNewsUploadImagePath(frame.attribs?.src);
    if (frame.tag === "input") return frame.attribs?.type !== "checkbox";
    return false;
  },
  transformTags: {
    b: "strong",
    i: "em",
    strike: "s",
    del: "s",
    ul: (tagName, attribs) => {
      const safeAttribs: Record<string, string> = {};
      if (attribs.class) safeAttribs.class = attribs.class;
      if (attribs["data-type"] === "taskList") safeAttribs["data-type"] = "taskList";
      return { tagName, attribs: safeAttribs };
    },
    li: (tagName, attribs) => {
      const safeAttribs: Record<string, string> = {};
      if (attribs.class) safeAttribs.class = attribs.class;
      if (attribs["data-type"] === "taskItem") {
        safeAttribs["data-type"] = "taskItem";
        safeAttribs["data-checked"] = attribs["data-checked"] === "true" ? "true" : "false";
      }
      return { tagName, attribs: safeAttribs };
    },
    input: (tagName, attribs) => {
      if (attribs.type !== "checkbox") {
        return { tagName, attribs: {} };
      }
      const safeAttribs: Record<string, string> = { type: "checkbox", disabled: "disabled" };
      if (attribs.checked !== undefined) safeAttribs.checked = "checked";
      return { tagName, attribs: safeAttribs };
    },
    th: (tagName, attribs) => sanitizeTableCellAttribs(tagName, attribs),
    td: (tagName, attribs) => sanitizeTableCellAttribs(tagName, attribs),
    a: (_tagName, attribs) => {
      const href = attribs.href ? attribs.href.trim() : "";
      const safeAttribs: Record<string, string> = { href, rel: "noopener noreferrer" };
      if (attribs.title) safeAttribs.title = attribs.title.trim();
      if (/^https?:\/\//i.test(href)) safeAttribs.target = "_blank";
      return { tagName: "a", attribs: safeAttribs };
    },
  },
};
