import React from "react";
import type { Editor } from "@tiptap/react";
import {
  Link as LinkIcon,
  Unlink,
  Undo2,
  Redo2,
  RemoveFormatting,
  ImagePlus,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { ToolbarButton } from "./ToolbarButton";
import { FontTypographyGroup } from "./FontFamilySizeDropdown";
import { ColorHighlightPicker } from "./ColorHighlightPicker";
import { EditorFormatButtons } from "./EditorFormatButtons";
import { EditorBlockButtons } from "./EditorBlockButtons";
import { TablePopover } from "./TablePopover";

export interface EditorToolbarProps {
  readonly editor: Editor | null;
  readonly disabled?: boolean;
  readonly isEditorReady: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onOpenLinkPrompt: () => void;
  readonly onUnlink: () => void;
  readonly onOpenImagePrompt: () => void;
  readonly isImagePromptOpen: boolean;
  readonly isFullscreen?: boolean;
  readonly onToggleFullscreen?: () => void;
}

const CLUSTER_CLASS =
  "inline-flex flex-wrap items-center gap-0.5 rounded-lg bg-white/85 border border-slate-200/80 px-1 py-0.5";

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  disabled = false,
  isEditorReady,
  canUndo,
  canRedo,
  onOpenLinkPrompt,
  onUnlink,
  onOpenImagePrompt,
  isImagePromptOpen,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const isActionDisabled = Boolean(disabled || !isEditorReady);

  const activeHeadingLevel = (
    editor?.isActive("heading", { level: 1 })
      ? 1
      : editor?.isActive("heading", { level: 2 })
      ? 2
      : editor?.isActive("heading", { level: 3 })
      ? 3
      : editor?.isActive("heading", { level: 4 })
      ? 4
      : 0
  ) as 0 | 1 | 2 | 3 | 4;

  const activeFontFamily = (editor?.getAttributes("textStyle")?.fontFamily as string) || "";
  const activeFontSize = (editor?.getAttributes("textStyle")?.fontSize as string) || "";
  const activeTextColor = (editor?.getAttributes("textStyle")?.color as string) || null;
  const activeHighlightColor =
    (editor?.getAttributes("highlight")?.color as string) ||
    (editor?.isActive("highlight") ? "#FEF08A" : null);

  const handleSetHeading = (level: 0 | 1 | 2 | 3 | 4) => {
    if (!editor) return;
    if (level === 0) {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().toggleHeading({ level }).run();
    }
  };

  return (
    <div className="bg-slate-50 border-b border-slate-200 rounded-t-xl p-1.5 sm:p-2 flex flex-wrap items-center gap-1.5 select-none">
      <div className={CLUSTER_CLASS} role="group" aria-label="Riwayat">
        <ToolbarButton
          onClick={() => editor?.chain().focus().undo().run()}
          disabled={Boolean(disabled || !canUndo)}
          title="Urungkan (Ctrl+Z)"
          ariaLabel="Urungkan"
        >
          <Undo2 className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().redo().run()}
          disabled={Boolean(disabled || !canRedo)}
          title="Ulangi (Ctrl+Y)"
          ariaLabel="Ulangi"
        >
          <Redo2 className="w-4 h-4" />
        </ToolbarButton>
      </div>

      <div className={CLUSTER_CLASS} role="group" aria-label="Tipografi">
        <FontTypographyGroup
          activeHeadingLevel={activeHeadingLevel}
          activeFontFamily={activeFontFamily}
          activeFontSize={activeFontSize}
          disabled={isActionDisabled}
          onSetHeading={handleSetHeading}
          onSetFontFamily={(font) => editor?.chain().focus().setFontFamily(font).run()}
          onUnsetFontFamily={() => editor?.chain().focus().unsetFontFamily().run()}
          onSetFontSize={(size) => editor?.chain().focus().setFontSize(size).run()}
          onUnsetFontSize={() => editor?.chain().focus().unsetFontSize().run()}
        />
      </div>

      <div className={CLUSTER_CLASS} role="group" aria-label="Format Teks">
        <EditorFormatButtons editor={editor} disabled={isActionDisabled} />
        <ColorHighlightPicker
          activeTextColor={activeTextColor}
          activeHighlightColor={activeHighlightColor}
          disabled={isActionDisabled}
          onSetTextColor={(hex) => editor?.chain().focus().setColor(hex).run()}
          onResetTextColor={() => editor?.chain().focus().unsetColor().run()}
          onSetHighlightColor={(hex) => editor?.chain().focus().setHighlight({ color: hex }).run()}
          onResetHighlightColor={() => editor?.chain().focus().unsetHighlight().run()}
        />
      </div>

      <div className={CLUSTER_CLASS} role="group" aria-label="Paragraf dan Daftar">
        <EditorBlockButtons editor={editor} disabled={isActionDisabled} />
      </div>

      <div className={CLUSTER_CLASS} role="group" aria-label="Sisipan dan Media">
        <ToolbarButton
          onClick={onOpenLinkPrompt}
          isActive={editor?.isActive("link")}
          disabled={isActionDisabled}
          title="Sisipkan/Ubah Tautan (Link)"
          ariaLabel="Sisipkan Tautan"
        >
          <LinkIcon className="w-4 h-4" />
        </ToolbarButton>
        {editor?.isActive("link") && (
          <ToolbarButton
            onClick={onUnlink}
            disabled={isActionDisabled}
            title="Hapus Tautan (Unlink)"
            ariaLabel="Hapus Tautan"
          >
            <Unlink className="w-4 h-4 text-red-500" />
          </ToolbarButton>
        )}
        <TablePopover editor={editor} disabled={isActionDisabled} />
        <ToolbarButton
          onClick={onOpenImagePrompt}
          isActive={isImagePromptOpen}
          disabled={isActionDisabled}
          title="Sisipkan Gambar"
          ariaLabel="Sisipkan Gambar"
        >
          <ImagePlus className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
          disabled={isActionDisabled}
          title="Hapus Semua Format (Clear Formatting)"
          ariaLabel="Hapus Format"
        >
          <RemoveFormatting className="w-4 h-4" />
        </ToolbarButton>
      </div>

      {onToggleFullscreen && (
        <div className={`${CLUSTER_CLASS} ml-auto`} role="group" aria-label="Tampilan Editor">
          <ToolbarButton
            onClick={onToggleFullscreen}
            isActive={isFullscreen}
            disabled={isActionDisabled}
            title={isFullscreen ? "Keluar Layar Penuh (Esc)" : "Mode Layar Penuh"}
            ariaLabel={isFullscreen ? "Keluar Layar Penuh" : "Mode Layar Penuh"}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-[#D97706]" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </ToolbarButton>
        </div>
      )}
    </div>
  );
};
