import React, { useState, useRef, useCallback } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import {
  ArticleImageControls,
  IMAGE_SIZE_PRESETS,
  type ImageNodeAlign,
  type ImageNodeSize,
} from "./ArticleImageControls";

export function snapWidthPercentToPreset(percent: number): ImageNodeSize {
  if (percent <= 37) return "25";
  if (percent <= 62) return "50";
  if (percent <= 87) return "75";
  return "100";
}

function getSizeWidthClass(size: ImageNodeSize): string {
  if (size === "25") return "w-1/4";
  if (size === "50") return "w-1/2";
  if (size === "75") return "w-3/4";
  return "w-full";
}

function getAlignContainerClass(align: ImageNodeAlign): string {
  if (align === "right") return "ml-auto";
  if (align === "center") return "mx-auto";
  return "";
}

export const ArticleImageNodeView: React.FC<ReactNodeViewProps> = ({
  node,
  selected,
  editor,
  updateAttributes,
}) => {
  const figureRef = useRef<HTMLElement>(null);
  const src = String(node.attrs.src ?? "");
  const alt = String(node.attrs.alt ?? "");
  const caption = String(node.attrs.caption ?? "");
  const size = (IMAGE_SIZE_PRESETS.includes(node.attrs.size as ImageNodeSize)
    ? node.attrs.size
    : "100") as ImageNodeSize;
  const align = (
    node.attrs.align === "left" || node.attrs.align === "right" ? node.attrs.align : "center"
  ) as ImageNodeAlign;

  const [dragSizePreview, setDragSizePreview] = useState<ImageNodeSize | null>(null);
  const isEditable = editor.isEditable;
  const activeSize = dragSizePreview ?? size;

  const handleResizePointerDown = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!isEditable) return;
      e.preventDefault();
      e.stopPropagation();

      const figureEl = figureRef.current;
      const boxEl = figureEl?.querySelector("[data-image-box='true']") as HTMLElement | null;
      const containerWidth = figureEl?.parentElement?.clientWidth || figureEl?.clientWidth || 640;
      const startWidth = boxEl?.getBoundingClientRect().width || containerWidth;
      const startX = e.clientX;
      let latestSize: ImageNodeSize = size;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const nextWidth = Math.max(80, Math.min(containerWidth, startWidth + (moveEvent.clientX - startX)));
        latestSize = snapWidthPercentToPreset((nextWidth / containerWidth) * 100);
        setDragSizePreview(latestSize);
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        setDragSizePreview(null);
        updateAttributes({ size: latestSize });
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [isEditable, size, updateAttributes]
  );

  return (
    <NodeViewWrapper as="figure" ref={figureRef} className="my-6 select-none">
      <div
        data-image-box="true"
        className={`relative ${getSizeWidthClass(activeSize)} ${getAlignContainerClass(align)} max-w-full rounded-lg transition-shadow ${
          selected && isEditable ? "ring-2 ring-[#D97706] ring-offset-2" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="block w-full h-auto rounded-lg border border-slate-200"
        />

        {selected && isEditable && (
          <>
            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-900/85 text-white text-[10px] font-semibold pointer-events-none">
              {activeSize}%
            </span>
            <button
              type="button"
              onMouseDown={handleResizePointerDown}
              aria-label="Seret untuk mengubah ukuran gambar"
              title="Seret sudut untuk ubah ukuran (25% / 50% / 75% / 100%)"
              className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-xs bg-[#D97706] border-2 border-white shadow-md cursor-nwse-resize hover:scale-110 transition-transform"
            />
          </>
        )}
      </div>

      {caption && (
        <figcaption className="mt-2 text-xs leading-relaxed italic text-slate-500 text-center">
          {caption}
        </figcaption>
      )}

      {selected && isEditable && (
        <ArticleImageControls
          alt={alt}
          caption={caption}
          size={size}
          align={align}
          onUpdate={updateAttributes}
        />
      )}
    </NodeViewWrapper>
  );
};
