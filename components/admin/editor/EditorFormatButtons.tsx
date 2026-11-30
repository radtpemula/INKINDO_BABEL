import React from "react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
} from "lucide-react";
import { ToolbarButton } from "./ToolbarButton";

export interface EditorFormatButtonsProps {
  readonly editor: Editor | null;
  readonly disabled: boolean;
}

export const EditorFormatButtons: React.FC<EditorFormatButtonsProps> = ({
  editor,
  disabled,
}) => {
  return (
    <>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleBold().run()}
        isActive={editor?.isActive("bold")}
        disabled={disabled}
        title="Tebal (Ctrl+B)"
        ariaLabel="Tebal"
      >
        <Bold className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleItalic().run()}
        isActive={editor?.isActive("italic")}
        disabled={disabled}
        title="Miring (Ctrl+I)"
        ariaLabel="Miring"
      >
        <Italic className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleUnderline().run()}
        isActive={editor?.isActive("underline")}
        disabled={disabled}
        title="Garis Bawah (Ctrl+U)"
        ariaLabel="Garis Bawah"
      >
        <Underline className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleStrike().run()}
        isActive={editor?.isActive("strike")}
        disabled={disabled}
        title="Coret (Strikethrough)"
        ariaLabel="Coret"
      >
        <Strikethrough className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleSubscript().run()}
        isActive={editor?.isActive("subscript")}
        disabled={disabled}
        title="Teks Subskrip (Bawah)"
        ariaLabel="Subskrip"
      >
        <SubscriptIcon className="w-4 h-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor?.chain().focus().toggleSuperscript().run()}
        isActive={editor?.isActive("superscript")}
        disabled={disabled}
        title="Teks Superskrip (Atas)"
        ariaLabel="Superskrip"
      >
        <SuperscriptIcon className="w-4 h-4" />
      </ToolbarButton>
    </>
  );
};
