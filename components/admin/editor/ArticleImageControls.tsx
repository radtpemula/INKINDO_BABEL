import React, { useState, useCallback } from "react";
import { AlignLeft, AlignCenter, AlignRight, Pencil, Trash2, Check, X } from "lucide-react";

export type ImageNodeSize = "25" | "50" | "75" | "100";
export type ImageNodeAlign = "left" | "center" | "right";

export const IMAGE_SIZE_PRESETS: readonly ImageNodeSize[] = ["25", "50", "75", "100"];

interface ArticleImageControlsProps {
  readonly alt: string;
  readonly caption: string;
  readonly size: ImageNodeSize;
  readonly align: ImageNodeAlign;
  readonly onUpdate: (attrs: Record<string, string>) => void;
}

export const ArticleImageControls: React.FC<ArticleImageControlsProps> = ({
  alt,
  caption,
  size,
  align,
  onUpdate,
}) => {
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [draftAlt, setDraftAlt] = useState(alt);
  const [draftCaption, setDraftCaption] = useState(caption);

  const openMetaEditor = useCallback(() => {
    setDraftAlt(alt);
    setDraftCaption(caption);
    setIsEditingMeta(true);
  }, [alt, caption]);

  const saveMeta = useCallback(() => {
    onUpdate({
      alt: draftAlt.trim() || alt,
      caption: draftCaption.trim(),
    });
    setIsEditingMeta(false);
  }, [alt, draftAlt, draftCaption, onUpdate]);

  const handleMetaKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        saveMeta();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setIsEditingMeta(false);
      }
    },
    [saveMeta]
  );

  return (
    <div
      contentEditable={false}
      className="mt-2.5 p-2 rounded-xl bg-slate-900 text-slate-100 border border-slate-700/80 shadow-lg text-xs space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1" role="group" aria-label="Ukuran gambar">
          {IMAGE_SIZE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdate({ size: preset })}
              aria-pressed={size === preset}
              className={`px-2 py-1 rounded-md font-semibold transition ${
                size === preset
                  ? "bg-[#D97706] text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              }`}
            >
              {preset}%
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Posisi gambar">
          {(
            [
              { value: "left", label: "Posisi kiri", title: "Rata Kiri", Icon: AlignLeft },
              { value: "center", label: "Posisi tengah", title: "Rata Tengah", Icon: AlignCenter },
              { value: "right", label: "Posisi kanan", title: "Rata Kanan", Icon: AlignRight },
            ] as const
          ).map(({ value, label, title, Icon }) => (
            <button
              key={value}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdate({ align: value })}
              aria-label={label}
              aria-pressed={align === value}
              title={title}
              className={`p-1.5 rounded-md transition ${
                align === value
                  ? "bg-[#D97706] text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openMetaEditor}
            className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 font-medium transition"
          >
            <Pencil className="w-3 h-3" />
            <span>Alt & Caption</span>
          </button>
          {caption && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onUpdate({ caption: "" });
                setIsEditingMeta(false);
              }}
              aria-label="Hapus caption gambar"
              title="Hapus Caption"
              className="p-1.5 rounded-md bg-slate-800 hover:bg-red-950/70 text-red-300 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isEditingMeta && (
        <div className="pt-2 border-t border-slate-800 grid gap-2 sm:grid-cols-2">
          <label className="text-[11px] text-slate-300">
            Alt text
            <input
              type="text"
              value={draftAlt}
              onChange={(e) => setDraftAlt(e.target.value)}
              onKeyDown={handleMetaKeyDown}
              maxLength={160}
              placeholder="Deskripsi singkat gambar"
              className="mt-1 w-full rounded-md bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-hidden focus:border-[#D97706]"
            />
          </label>
          <label className="text-[11px] text-slate-300">
            Caption (kosongkan untuk hapus)
            <input
              type="text"
              value={draftCaption}
              onChange={(e) => setDraftCaption(e.target.value)}
              onKeyDown={handleMetaKeyDown}
              maxLength={200}
              placeholder="Keterangan gambar (opsional)"
              className="mt-1 w-full rounded-md bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-hidden focus:border-[#D97706]"
            />
          </label>
          <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setIsEditingMeta(false)}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              Batal
            </button>
            <button
              type="button"
              onClick={saveMeta}
              className="px-2.5 py-1 rounded-md bg-[#D97706] hover:bg-[#B45309] text-white font-semibold flex items-center gap-1"
            >
              <Check className="w-3 h-3" />
              Simpan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
