export const TIPTAP_EDITOR_SCOPED_CSS = `
  .tiptap {
    outline: none;
  }
  .tiptap p {
    margin-bottom: 0.75rem;
  }
  .tiptap p:last-child {
    margin-bottom: 0;
  }
  .tiptap h1 {
    font-size: 1.75rem;
    font-weight: 800;
    color: #0F172A;
    margin-top: 1.5rem;
    margin-bottom: 0.75rem;
    line-height: 1.25;
  }
  .tiptap h2 {
    font-size: 1.35rem;
    font-weight: 700;
    color: #0F172A;
    margin-top: 1.25rem;
    margin-bottom: 0.5rem;
    line-height: 1.3;
  }
  .tiptap h3 {
    font-size: 1.15rem;
    font-weight: 600;
    color: #1E293B;
    margin-top: 1rem;
    margin-bottom: 0.5rem;
    line-height: 1.35;
  }
  .tiptap h4 {
    font-size: 1rem;
    font-weight: 600;
    color: #334155;
    margin-top: 0.75rem;
    margin-bottom: 0.35rem;
    line-height: 1.4;
  }
  .tiptap ul {
    list-style-type: disc;
    padding-left: 1.5rem;
    margin-top: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .tiptap ol {
    list-style-type: decimal;
    padding-left: 1.5rem;
    margin-top: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .tiptap li {
    margin-bottom: 0.25rem;
  }
  .tiptap li p {
    margin-bottom: 0;
  }
  .tiptap blockquote {
    border-left: 4px solid #D97706;
    padding-left: 1rem;
    color: #475569;
    font-style: italic;
    margin-top: 0.75rem;
    margin-bottom: 0.75rem;
    background-color: #F8FAFC;
    padding-top: 0.25rem;
    padding-bottom: 0.25rem;
    border-radius: 0 0.375rem 0.375rem 0;
  }
  .tiptap hr {
    border: none;
    border-top: 1px solid #CBD5E1;
    margin: 1.5rem 0;
  }
  .tiptap a {
    color: #D97706;
    text-decoration: underline;
    text-underline-offset: 3px;
    font-weight: 500;
    cursor: pointer;
    border-radius: 0.1875rem;
  }
  .tiptap a:hover {
    color: #B45309;
  }
  .tiptap a:focus-visible {
    color: #B45309;
    outline: 2px solid #D97706;
    outline-offset: 2px;
  }
  .tiptap a strong,
  .tiptap strong a {
    color: inherit;
  }
  .tiptap mark {
    color: inherit;
    border-radius: 0.25rem;
    padding: 0.125rem 0.25rem;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .tiptap sub {
    vertical-align: sub;
    font-size: 0.75em;
  }
  .tiptap sup {
    vertical-align: super;
    font-size: 0.75em;
  }
  .tiptap .text-left { text-align: left; }
  .tiptap .text-center { text-align: center; }
  .tiptap .text-right { text-align: right; }
  .tiptap .text-justify { text-align: justify; }
  .tiptap figure {
    margin: 0.75rem 0;
  }
  .tiptap figure img {
    display: block;
    max-width: 100%;
    height: auto;
    border-radius: 0.5rem;
    border: 1px solid #E2E8F0;
  }
  .tiptap figure img.w-1\\/4 {
    width: 25%;
  }
  .tiptap figure img.w-1\\/2 {
    width: 50%;
  }
  .tiptap figure img.w-3\\/4 {
    width: 75%;
  }
  .tiptap figure img.w-full {
    width: 100%;
  }
  .tiptap figure img.mx-auto {
    margin-left: auto;
    margin-right: auto;
  }
  .tiptap figure img.ml-auto {
    margin-left: auto;
    margin-right: 0;
  }
  .tiptap figcaption {
    margin-top: 0.5rem;
    font-size: 0.75rem;
    line-height: 1.5;
    font-style: italic;
    color: #64748B;
    text-align: center;
  }
  .tiptap figure.ProseMirror-selectednode {
    outline: 2px solid #D97706;
    outline-offset: 3px;
    border-radius: 0.5rem;
  }
  .tiptap p.is-editor-empty:first-child::before {
    content: attr(data-placeholder);
    float: left;
    color: #94A3B8;
    pointer-events: none;
    height: 0;
  }
  .tiptap .tableWrapper {
    width: 100%;
    max-width: 100%;
    overflow-x: auto;
    margin: 1rem 0;
  }
  .tiptap table {
    border-collapse: collapse;
    width: 100%;
    table-layout: auto;
    margin: 0;
  }
  .tiptap th,
  .tiptap td {
    border: 1px solid #CBD5E1;
    padding: 0.5rem 0.75rem;
    vertical-align: top;
    position: relative;
    min-width: 84px;
  }
  .tiptap th {
    background-color: #F1F5F9;
    font-weight: 700;
    color: #0F172A;
    text-align: left;
  }
  .tiptap th p,
  .tiptap td p {
    margin-bottom: 0.25rem;
  }
  .tiptap th p:last-child,
  .tiptap td p:last-child {
    margin-bottom: 0;
  }
  .tiptap .selectedCell::after {
    content: "";
    position: absolute;
    inset: 0;
    background: rgba(217, 119, 6, 0.14);
    pointer-events: none;
    z-index: 2;
  }
  .tiptap ul[data-type="taskList"] {
    list-style: none;
    padding-left: 0.25rem;
    margin: 0.75rem 0;
  }
  .tiptap ul[data-type="taskList"] ul[data-type="taskList"] {
    margin: 0.35rem 0 0.2rem 0;
  }
  .tiptap li[data-type="taskItem"] {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin-bottom: 0.35rem;
  }
  .tiptap li[data-type="taskItem"] > label {
    flex: 0 0 auto;
    margin-top: 0.22rem;
    user-select: none;
    cursor: pointer;
  }
  .tiptap li[data-type="taskItem"] > label input[type="checkbox"] {
    width: 1rem;
    height: 1rem;
    accent-color: #D97706;
    cursor: pointer;
  }
  .tiptap li[data-type="taskItem"] > div {
    flex: 1 1 auto;
    min-width: 0;
  }
  .tiptap li[data-type="taskItem"][data-checked="true"] > div > p {
    color: #64748B;
    text-decoration: line-through;
  }
  .tiptap .editor-indent-1 { margin-left: 1.5rem; }
  .tiptap .editor-indent-2 { margin-left: 3rem; }
  .tiptap .editor-indent-3 { margin-left: 4.5rem; }
  .tiptap .editor-indent-4 { margin-left: 6rem; }
`;
