import React from "react";
import type { Editor } from "@tiptap/react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ListChecks,
  ListIndentDecrease,
  ListIndentIncrease,
  Quote,
  Minus,
} from "lucide-react";
import { ToolbarButton, ToolbarDivider } from "./ToolbarButton";

export interface EditorBlockButtonsProps {
  readonly editor: Editor | null;
  readonly disabled: boolean;
}

export const EditorBlockButtons: React.FC<EditorBlockButtonsProps> = ({
  editor,
  disabled,
}) => {
  const canIncreaseIndent = Boolean(!disabled && editor?.can().increaseIndent());
  const canDecreaseIndent = Boolean(!disabled && editor?.can().decreaseIndent());

  return (
    <>
      <ToolbarButton
        onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        isActive={editor?.isActive({ textAlign: "left" })}
        disabled={disabled}
        title="Rata Kiri"
        ariaLabel="Rata Kiri"
      >
        <AlignLeft className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        isActive={editor?.isActive({ textAlign: "center" })}
        disabled={disabled}
        title="Rata Tengah"
        ariaLabel="Rata Tengah"
      >
        <AlignCenter className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        isActive={editor?.isActive({ textAlign: "right" })}
        disabled={disabled}
        title="Rata Kanan"
        ariaLabel="Rata Kanan"
      >
        <AlignRight className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().setTextAlign("justify").run()}
        isActive={editor?.isActive({ textAlign: "justify" })}
        disabled={disabled}
        title="Rata Kiri-Kanan (Justify)"
        ariaLabel="Rata Kiri-Kanan"
      >
        <AlignJustify className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleBulletList().run()}
        isActive={editor?.isActive("bulletList")}
        disabled={disabled}
        title="Daftar Poin (Bullet List)"
        ariaLabel="Daftar Poin"
      >
        <List className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        isActive={editor?.isActive("orderedList")}
        disabled={disabled}
        title="Daftar Nomor (Numbered List)"
        ariaLabel="Daftar Nomor"
      >
        <ListOrdered className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleTaskList().run()}
        isActive={editor?.isActive("taskList")}
        disabled={disabled}
        title="Daftar Checklist (Task List)"
        ariaLabel="Daftar Checklist"
      >
        <ListChecks className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().decreaseIndent().run()}
        disabled={!canDecreaseIndent}
        title="Kurangi Indentasi (Ctrl+[)"
        ariaLabel="Kurangi Indentasi"
      >
        <ListIndentDecrease className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().increaseIndent().run()}
        disabled={!canIncreaseIndent}
        title="Tambah Indentasi (Ctrl+])"
        ariaLabel="Tambah Indentasi"
      >
        <ListIndentIncrease className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        isActive={editor?.isActive("blockquote")}
        disabled={disabled}
        title="Kutipan (Blockquote)"
        ariaLabel="Kutipan"
      >
        <Quote className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        disabled={disabled}
        title="Garis Pemisah (Horizontal Rule)"
        ariaLabel="Garis Pemisah"
      >
        <Minus className="w-4 h-4" />
      </ToolbarButton>
    </>
  );
};
