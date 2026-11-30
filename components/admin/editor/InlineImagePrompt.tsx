import React from "react";
import { ImagePlus, Upload, Loader2 } from "lucide-react";
import type { ArticleImageAlign, ArticleImageSize } from "../article-image-extension";

interface InlineImagePromptProps {
  readonly isOpen: boolean;
  readonly isUploadingImage: boolean;
  readonly imageFile: File | null;
  readonly imageAlt: string;
  readonly imageCaption: string;
  readonly imageSize: ArticleImageSize;
  readonly imageAlign: ArticleImageAlign;
  readonly imageError: string;
  readonly imageInputRef: React.RefObject<HTMLInputElement | null>;
  readonly onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  readonly onAltChange: (alt: string) => void;
  readonly onCaptionChange: (caption: string) => void;
  readonly onSizeChange: (size: ArticleImageSize) => void;
  readonly onAlignChange: (align: ArticleImageAlign) => void;
  readonly onInsert: () => void;
  readonly onCancel: () => void;
}

export const InlineImagePrompt: React.FC<InlineImagePromptProps> = ({
  isOpen,
  isUploadingImage,
  imageFile,
  imageAlt,
  imageCaption,
  imageSize,
  imageAlign,
  imageError,
  imageInputRef,
  onFileChange,
  onAltChange,
  onCaptionChange,
  onSizeChange,
  onAlignChange,
  onInsert,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="bg-slate-50 border-b border-slate-200 px-3 py-3 text-xs">
      <div className="flex items-center gap-1.5 mb-2 font-semibold text-slate-700">
        <ImagePlus className="w-3.5 h-3.5 text-[#D97706]" />
        Sisipkan Gambar
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="sm:col-span-2 font-medium text-slate-600">
          Berkas gambar (JPEG, PNG, WebP, maks. 5 MB)
          <input
            ref={imageInputRef}
            id="article-image-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileChange}
            disabled={isUploadingImage}
            className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-slate-200 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-300"
          />
        </label>

        <label className="font-medium text-slate-600">
          Alt text <span className="text-red-500">*</span>
          <input
            id="article-image-alt"
            type="text"
            value={imageAlt}
            onChange={(e) => onAltChange(e.target.value)}
            disabled={isUploadingImage}
            maxLength={160}
            placeholder="Deskripsi singkat gambar"
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#D97706] focus:ring-1 focus:ring-[#D97706]"
          />
        </label>

        <label className="font-medium text-slate-600">
          Caption (opsional)
          <input
            id="article-image-caption"
            type="text"
            value={imageCaption}
            onChange={(e) => onCaptionChange(e.target.value)}
            disabled={isUploadingImage}
            maxLength={200}
            placeholder="Keterangan di bawah gambar"
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#D97706] focus:ring-1 focus:ring-[#D97706]"
          />
        </label>

        <label className="font-medium text-slate-600">
          Ukuran gambar
          <select
            id="article-image-size"
            value={imageSize}
            onChange={(e) => onSizeChange(e.target.value as ArticleImageSize)}
            disabled={isUploadingImage}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#D97706] focus:ring-1 focus:ring-[#D97706]"
          >
            <option value="25">25%</option>
            <option value="50">50%</option>
            <option value="75">75%</option>
            <option value="100">100%</option>
          </select>
        </label>

        <label className="font-medium text-slate-600">
          Posisi gambar
          <select
            id="article-image-align"
            value={imageAlign}
            onChange={(e) => onAlignChange(e.target.value as ArticleImageAlign)}
            disabled={isUploadingImage}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-hidden focus:border-[#D97706] focus:ring-1 focus:ring-[#D97706]"
          >
            <option value="left">Kiri</option>
            <option value="center">Tengah</option>
            <option value="right">Kanan</option>
          </select>
        </label>
      </div>

      {imageFile && (
        <p className="mt-2 text-[11px] text-slate-500">
          {imageFile.name} • {(imageFile.size / 1024).toFixed(0)} KB
        </p>
      )}

      {imageError && (
        <p aria-live="polite" className="mt-2 font-medium text-red-600">
          {imageError}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onInsert}
          disabled={Boolean(isUploadingImage || !imageFile)}
          className="px-2.5 py-1 bg-[#D97706] hover:bg-[#B45309] text-white rounded-md font-semibold flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isUploadingImage ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          {isUploadingImage ? "Mengunggah..." : "Unggah & Sisipkan"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={Boolean(isUploadingImage)}
          className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Batal
        </button>
      </div>
    </div>
  );
};
