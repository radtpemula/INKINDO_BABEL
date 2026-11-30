"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extension-placeholder";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Highlight } from "@tiptap/extension-highlight";
import { FontFamily } from "@tiptap/extension-font-family";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { CharacterCount } from "@tiptap/extension-character-count";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { TaskList } from "@tiptap/extension-list/task-list";
import { TaskItem } from "@tiptap/extension-list/task-item";
import {
  ArticleImage,
  type ArticleImageAlign,
  type ArticleImageSize,
} from "./article-image-extension";
import {
  CustomTextAlign,
  FontSize,
  IndentExtension,
  LinkModal,
  type LinkModalPayload,
  EditorToolbar,
  InlineImagePrompt,
  TIPTAP_EDITOR_SCOPED_CSS,
} from "./editor";

export { CustomTextAlign } from "./editor";

export interface ToolbarButtonProps {
  readonly onClick: () => void;
  readonly isActive?: boolean;
  readonly disabled?: boolean;
  readonly title: string;
  readonly ariaLabel: string;
  readonly children: React.ReactNode;
}

export function ToolbarButton({
  onClick,
  isActive = false,
  disabled = false,
  title,
  ariaLabel,
  children,
}: ToolbarButtonProps) {
  const isDisabled = Boolean(disabled);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseDown={(e) => e.preventDefault()}
      disabled={isDisabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={isActive}
      className={`p-1.5 rounded-md text-xs font-medium flex items-center justify-center transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#D97706] ${
        isDisabled
          ? "opacity-35 cursor-not-allowed text-slate-400 bg-transparent"
          : isActive
          ? "bg-amber-100 text-[#D97706] border border-amber-300 font-semibold shadow-2xs"
          : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 border border-transparent"
      }`}
    >
      {children}
    </button>
  );
}

export function ToolbarDivider() {
  return <div className="w-[1px] h-5 bg-slate-200 mx-0.5 shrink-0" aria-hidden="true" />;
}

const ALLOWED_INLINE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_INLINE_IMAGE_BYTES = 5 * 1024 * 1024;

interface InlineUploadResponse {
  readonly success?: boolean;
  readonly error?: string;
  readonly data?: {
    readonly publicPath?: string;
    readonly uploadToken?: string;
  };
}

export interface RichTextEditorProps {
  readonly value?: string;
  readonly initialContent?: string;
  readonly onChange?: (html: string) => void;
  readonly onBlur?: () => void;
  readonly onInlineImageUploaded?: (info: { publicPath: string; uploadToken: string }) => void;
  readonly disabled?: boolean;
  readonly placeholder?: string;
  readonly error?: string;
  readonly id?: string;
  readonly name?: string;
  readonly minHeight?: string;
  readonly className?: string;
}

const emptySubscribe = () => () => {};

export function RichTextEditor({
  value,
  initialContent = "",
  onChange,
  onBlur,
  onInlineImageUploaded,
  disabled = false,
  placeholder = "Tulis isi berita...",
  error,
  id,
  name,
  minHeight = "240px",
  className = "",
}: RichTextEditorProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkModalInitialUrl, setLinkModalInitialUrl] = useState("");
  const [linkModalInitialText, setLinkModalInitialText] = useState("");
  const [linkModalInitialTarget, setLinkModalInitialTarget] = useState<"_blank" | "_self">("_self");
  const [hasSelectionForLink, setHasSelectionForLink] = useState(false);
  const [isEditingExistingLink, setIsEditingExistingLink] = useState(false);

  const [contentVersion, setContentVersion] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastHtmlRef = useRef(value !== undefined ? value : initialContent);

  const [isImagePromptOpen, setIsImagePromptOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageAlt, setImageAlt] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [imageSize, setImageSize] = useState<ArticleImageSize>("100");
  const [imageAlign, setImageAlign] = useState<ArticleImageAlign>("center");
  const [imageError, setImageError] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const insertImageLockRef = useRef(false);
  const imageInsertPosRef = useRef<number | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const extensions = useMemo(() => {
    return [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4],
        },
        code: false,
        codeBlock: false,
        horizontalRule: {},
        link: {
          openOnClick: false,
          HTMLAttributes: {
            rel: "noopener noreferrer",
            target: "_blank",
          },
        },
      }),
      CustomTextAlign.configure({
        types: ["heading", "paragraph", "blockquote"],
        alignments: ["left", "center", "right", "justify"],
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      FontFamily,
      FontSize,
      IndentExtension,
      Subscript,
      Superscript,
      CharacterCount,
      Table.configure({
        resizable: false,
        renderWrapper: false,
        cellMinWidth: 96,
      }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({
        nested: true,
        a11y: {
          checkboxLabel: (node) =>
            `Tandai item checklist: ${node.textContent || "item kosong"}`,
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: "is-editor-empty",
      }),
      ArticleImage.configure({
        allowBase64: false,
      }),
    ];
  }, [placeholder]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value !== undefined ? value : initialContent,
    editable: !disabled,
    editorProps: {
      attributes: {
        id: id || "rich-text-editor-content",
        class:
          "tiptap prose max-w-none focus:outline-hidden p-4 text-slate-800 text-sm sm:text-base leading-relaxed",
        style: `min-height: ${minHeight};`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      lastHtmlRef.current = html;
      setContentVersion((v) => v + 1);
      onChange?.(html);
    },
    onSelectionUpdate: () => {
      setContentVersion((v) => v + 1);
    },
    onBlur: () => {
      onBlur?.();
    },
  });

  const isEditorReady = Boolean(isMounted && editor);
  const canUndo = Boolean(isEditorReady && editor?.can().chain().undo().run());
  const canRedo = Boolean(isEditorReady && editor?.can().chain().redo().run());

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;
    const targetValue = value !== undefined ? value : initialContent;
    if (targetValue === undefined) return;

    const currentHtml = editor.getHTML();
    if (targetValue !== lastHtmlRef.current && targetValue !== currentHtml) {
      lastHtmlRef.current = targetValue;
      editor.commands.setContent(targetValue, { emitUpdate: false });
    }
  }, [value, initialContent, editor]);

  const handleOpenLinkModal = useCallback(() => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const hasSel = from !== to;
    const isExisting = editor.isActive("link");
    const existingAttrs = editor.getAttributes("link");
    const existingHref = (existingAttrs?.href as string) || "";
    const existingTarget =
      (existingAttrs?.target as "_blank" | "_self") ||
      (existingHref.startsWith("http") ? "_blank" : "_self");

    let selectedText = "";
    if (hasSel) {
      selectedText = editor.state.doc.textBetween(from, to, " ");
    } else if (isExisting) {
      const node = editor.state.doc.nodeAt(from);
      selectedText = node?.text || "";
    }

    setHasSelectionForLink(hasSel);
    setIsEditingExistingLink(isExisting);
    setLinkModalInitialUrl(existingHref);
    setLinkModalInitialText(selectedText);
    setLinkModalInitialTarget(existingTarget);
    setIsLinkModalOpen(true);
  }, [editor]);

  const handleApplyLink = useCallback(
    (payload: LinkModalPayload) => {
      if (!editor) return;
      const { url, text, target = "_self" } = payload;
      const linkAttrs = {
        href: url,
        target,
        rel: target === "_blank" ? "noopener noreferrer" : undefined,
      };

      if (!hasSelectionForLink && !isEditingExistingLink && text) {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "text",
            text,
            marks: [{ type: "link", attrs: linkAttrs }],
          })
          .run();
      } else {
        if (text && text !== linkModalInitialText) {
          editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .insertContent({
              type: "text",
              text,
              marks: [{ type: "link", attrs: linkAttrs }],
            })
            .run();
        } else {
          editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .setLink(linkAttrs)
            .run();
        }
      }
      setIsLinkModalOpen(false);
    },
    [editor, hasSelectionForLink, isEditingExistingLink, linkModalInitialText]
  );

  const handleUnlink = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setIsLinkModalOpen(false);
  }, [editor]);

  const resetImageForm = useCallback(() => {
    setImageFile(null);
    setImageAlt("");
    setImageCaption("");
    setImageSize("100");
    setImageAlign("center");
    setImageError("");
    imageInsertPosRef.current = null;
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }, []);

  const handleOpenImagePrompt = useCallback(() => {
    if (!editor) return;
    imageInsertPosRef.current = editor.state.selection.from;
    setImageError("");
    setIsImagePromptOpen(true);
    setTimeout(() => {
      imageInputRef.current?.focus();
    }, 50);
  }, [editor]);

  const handleCancelImage = useCallback(() => {
    if (isUploadingImage) return;
    setIsImagePromptOpen(false);
    resetImageForm();
    editor?.commands.focus();
  }, [editor, isUploadingImage, resetImageForm]);

  const handleImageFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setImageError("");

    if (!file) {
      setImageFile(null);
      return;
    }

    if (file.size <= 0) {
      setImageFile(null);
      setImageError("Ukuran berkas gambar kosong.");
      event.target.value = "";
      return;
    }

    if (!ALLOWED_INLINE_IMAGE_TYPES.includes(file.type)) {
      setImageFile(null);
      setImageError("Format berkas harus JPEG, PNG, atau WebP.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_INLINE_IMAGE_BYTES) {
      setImageFile(null);
      setImageError("Ukuran berkas melebihi batas maksimum 5 MB.");
      event.target.value = "";
      return;
    }

    setImageFile(file);
  }, []);

  const handleInsertImage = useCallback(async () => {
    if (
      !editor ||
      editor.isDestroyed ||
      !imageFile ||
      isUploadingImage ||
      insertImageLockRef.current
    ) {
      return;
    }

    const alt = imageAlt.trim();
    if (!alt) {
      setImageError("Alt text wajib diisi.");
      return;
    }

    insertImageLockRef.current = true;
    setIsUploadingImage(true);
    setImageError("");

    try {
      const formData = new FormData();
      formData.append("file", imageFile);

      const response = await fetch("/api/admin/news-inline-upload", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json().catch(() => null)) as InlineUploadResponse | null;
      const publicPath = payload?.data?.publicPath;
      const uploadToken = payload?.data?.uploadToken;

      if (!response.ok || !payload?.success || !publicPath) {
        setImageError(payload?.error || "Gagal mengunggah gambar. Silakan coba lagi.");
        return;
      }

      if (uploadToken) {
        onInlineImageUploaded?.({ publicPath, uploadToken });
      }

      if (editor.isDestroyed) {
        return;
      }

      const position = Math.min(
        imageInsertPosRef.current ?? editor.state.selection.from,
        editor.state.doc.content.size
      );

      editor
        .chain()
        .focus()
        .insertContentAt(position, {
          type: "articleImage",
          attrs: {
            src: publicPath,
            alt,
            caption: imageCaption.trim(),
            size: imageSize,
            align: imageAlign,
          },
        })
        .run();

      setIsImagePromptOpen(false);
      resetImageForm();
    } catch {
      setImageError("Tidak dapat menghubungi server. Periksa koneksi Anda.");
    } finally {
      insertImageLockRef.current = false;
      setIsUploadingImage(false);
    }
  }, [
    editor,
    imageFile,
    imageAlt,
    imageCaption,
    imageSize,
    imageAlign,
    isUploadingImage,
    resetImageForm,
    onInlineImageUploaded,
  ]);

  const wordCount = useMemo(() => {
    void contentVersion;
    if (!editor) return 0;
    const words = editor.storage.characterCount?.words?.();
    if (typeof words === "number") return words;
    const text = editor.getText().trim();
    if (!text) return 0;
    return text.split(/\s+/).filter(Boolean).length;
  }, [editor, contentVersion]);

  const charCount = useMemo(() => {
    void contentVersion;
    if (!editor) return 0;
    const chars = editor.storage.characterCount?.characters?.();
    if (typeof chars === "number") return chars;
    return editor.getText().length;
  }, [editor, contentVersion]);

  const activeFormatLabel = useMemo(() => {
    void contentVersion;
    if (!editor) return "Paragraf";
    if (editor.isActive("heading", { level: 1 })) return "Judul (H1)";
    if (editor.isActive("heading", { level: 2 })) return "Judul (H2)";
    if (editor.isActive("heading", { level: 3 })) return "Subjudul (H3)";
    if (editor.isActive("heading", { level: 4 })) return "Subjudul (H4)";
    if (editor.isActive("blockquote")) return "Kutipan";
    if (editor.isActive("taskList")) return "Checklist";
    if (editor.isActive("bulletList")) return "Daftar Titik";
    if (editor.isActive("orderedList")) return "Daftar Nomor";
    return "Paragraf";
  }, [editor, contentVersion]);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        editor?.commands.focus();
      });
    }
  }, [editor]);

  useEffect(() => {
    if (!isFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (event.defaultPrevented || isLinkModalOpen || isImagePromptOpen) return;
      event.preventDefault();
      event.stopPropagation();
      setIsFullscreen(false);
      window.requestAnimationFrame(() => {
        editor?.commands.focus();
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen, isLinkModalOpen, isImagePromptOpen, editor]);

  const editorBody = (
    <>
      <style dangerouslySetInnerHTML={{ __html: TIPTAP_EDITOR_SCOPED_CSS }} />

      <EditorToolbar
        editor={editor}
        disabled={disabled}
        isEditorReady={isEditorReady}
        canUndo={canUndo}
        canRedo={canRedo}
        onOpenLinkPrompt={handleOpenLinkModal}
        onUnlink={handleUnlink}
        onOpenImagePrompt={handleOpenImagePrompt}
        isImagePromptOpen={isImagePromptOpen}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <LinkModal
        isOpen={isLinkModalOpen}
        initialUrl={linkModalInitialUrl}
        initialText={linkModalInitialText}
        initialTarget={linkModalInitialTarget}
        hasSelection={hasSelectionForLink}
        isEditingExisting={isEditingExistingLink}
        onClose={() => {
          setIsLinkModalOpen(false);
          editor?.commands.focus();
        }}
        onApply={handleApplyLink}
        onRemove={handleUnlink}
      />

      <InlineImagePrompt
        isOpen={isImagePromptOpen}
        isUploadingImage={isUploadingImage}
        imageFile={imageFile}
        imageAlt={imageAlt}
        imageCaption={imageCaption}
        imageSize={imageSize}
        imageAlign={imageAlign}
        imageError={imageError}
        imageInputRef={imageInputRef}
        onFileChange={handleImageFileChange}
        onAltChange={setImageAlt}
        onCaptionChange={setImageCaption}
        onSizeChange={setImageSize}
        onAlignChange={setImageAlign}
        onInsert={handleInsertImage}
        onCancel={handleCancelImage}
      />

      <div className={isFullscreen ? "flex-1 min-h-0 overflow-y-auto bg-white" : ""}>
        <EditorContent editor={editor} />
      </div>

      <div className={`bg-slate-50/80 border-t border-slate-200 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 select-none ${error ? "" : "rounded-b-xl"}`}>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span>
            Format: <strong className="font-semibold text-slate-700">{activeFormatLabel}</strong>
          </span>
          {editor?.isActive({ textAlign: "center" }) && (
            <span className="text-amber-700 bg-amber-50 px-1 rounded">Rata Tengah</span>
          )}
          {editor?.isActive({ textAlign: "right" }) && (
            <span className="text-amber-700 bg-amber-50 px-1 rounded">Rata Kanan</span>
          )}
          {editor?.isActive({ textAlign: "justify" }) && (
            <span className="text-amber-700 bg-amber-50 px-1 rounded">Rata Kiri-Kanan</span>
          )}
          {editor?.isActive("link") && (
            <span className="text-blue-700 bg-blue-50 px-1 rounded">Memiliki Tautan</span>
          )}
          {editor?.isActive("table") && (
            <span className="text-amber-800 bg-amber-100/80 px-1.5 rounded font-medium">Di Dalam Tabel</span>
          )}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span>{wordCount} kata</span>
          <span>•</span>
          <span>{charCount} karakter</span>
          {isFullscreen && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="ml-1 px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold transition-colors"
            >
              Esc • Keluar Fullscreen
            </button>
          )}
        </div>
      </div>

      {error && <p className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 border-t border-red-200 rounded-b-xl">{error}</p>}
    </>
  );

  if (isFullscreen && isMounted && typeof document !== "undefined") {
    return (
      <>
        {name && <input type="hidden" name={name} value={value !== undefined ? value : initialContent} />}
        <div className={`border rounded-xl bg-slate-50 p-4 text-xs text-slate-500 text-center ${className}`}>
          Editor sedang dalam mode Layar Penuh.
        </div>
        {createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Editor Layar Penuh"
            className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs p-2 sm:p-5 flex flex-col"
          >
            <div className="flex flex-col flex-1 min-h-0 w-full max-w-6xl mx-auto rounded-2xl border border-slate-300 bg-white shadow-2xl overflow-hidden tiptap-fullscreen">
              {editorBody}
            </div>
          </div>,
          document.body
        )}
      </>
    );
  }

  return (
    <div
      className={`border rounded-xl bg-white overflow-visible transition-colors ${
        error
          ? "border-red-400 ring-2 ring-red-100"
          : "border-slate-300 focus-within:border-[#D97706] focus-within:ring-2 focus-within:ring-[#D97706]/20"
      } ${disabled ? "opacity-75 bg-slate-50 cursor-not-allowed" : ""} ${className}`}
    >
      {name && <input type="hidden" name={name} value={value !== undefined ? value : initialContent} />}
      {editorBody}
    </div>
  );
}

export default RichTextEditor;
