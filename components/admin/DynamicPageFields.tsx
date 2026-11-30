"use client";

import React from "react";
import { RichTextEditor } from "./RichTextEditor";
import type { PageTemplate } from "@/lib/admin/dynamic-page-types";

export interface DynamicPageFormState {
  readonly title: string;
  readonly slug: string;
  readonly template: PageTemplate;
  readonly category: string;
  readonly excerpt: string;
  readonly content: string;
  readonly customData: string;
  readonly metaTitle: string;
  readonly metaDescription: string;
  readonly isPublished: boolean;
}

interface DynamicPageFieldsProps {
  readonly formState: DynamicPageFormState;
  readonly formErrors: Partial<Record<keyof DynamicPageFormState, string>>;
  readonly onChange: <K extends keyof DynamicPageFormState>(key: K, value: DynamicPageFormState[K]) => void;
  readonly onInlineImageUploaded?: (info: { publicPath: string; uploadToken: string }) => void;
}

export const DynamicPageFields: React.FC<DynamicPageFieldsProps> = ({
  formState,
  formErrors,
  onChange,
  onInlineImageUploaded,
}) => {
  return (
    <div className="space-y-4">
      {/* Judul & Slug */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Judul Halaman <span className="text-amber-400">*</span>
          </label>
          <input
            type="text"
            value={formState.title}
            onChange={(e) => onChange("title", e.target.value)}
            placeholder="Contoh: Profil Organisasi"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
          />
          {formErrors.title && <p className="text-xs text-red-400 mt-1">{formErrors.title}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Slug URL <span className="text-amber-400">*</span>
          </label>
          <div className="flex items-center">
            <span className="px-2.5 py-2 bg-slate-800 border border-r-0 border-slate-700 rounded-l-lg text-xs text-slate-400 font-mono">
              /
            </span>
            <input
              type="text"
              value={formState.slug}
              onChange={(e) => onChange("slug", e.target.value)}
              placeholder="profil-organisasi atau layanan/sertifikasi"
              className="w-full px-3 py-2 rounded-r-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
            />
          </div>
          {formErrors.slug ? (
            <p className="text-xs text-red-400 mt-1">{formErrors.slug}</p>
          ) : (
            <p className="text-[11px] text-slate-400 mt-1">
              Gunakan huruf kecil, angka, dan tanda hubung (-). Contoh bersarang: <code className="text-amber-400 font-mono">layanan/sertifikasi</code>. Jalur sistem seperti <code className="text-slate-500 font-mono">babel-and-adt, api, berita-informasi</code> dilindungi.
            </p>
          )}
        </div>
      </div>

      {/* Kategori */}
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">Kategori / Label Tambahan</label>
        <input
          type="text"
          value={formState.category}
          onChange={(e) => onChange("category", e.target.value)}
          placeholder="Contoh: Profil / Layanan"
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
        />
      </div>

      {/* Excerpt */}
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">Ringkasan Singkat (Excerpt)</label>
        <textarea
          rows={2}
          value={formState.excerpt}
          onChange={(e) => onChange("excerpt", e.target.value)}
          placeholder="Ringkasan isi halaman untuk kartu atau pratinjau..."
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
        />
      </div>

      {/* Konten Editor Tiptap */}
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1">
          Konten Halaman (Editor Tiptap) <span className="text-amber-400">*</span>
        </label>
        <RichTextEditor
          value={formState.content}
          onChange={(html) => onChange("content", html)}
          onInlineImageUploaded={onInlineImageUploaded}
          placeholder="Tuliskan isi konten halaman secara lengkap..."
          minHeight="240px"
          error={formErrors.content}
        />
      </div>

      {/* SEO Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Meta Title (SEO)</label>
          <input
            type="text"
            value={formState.metaTitle}
            onChange={(e) => onChange("metaTitle", e.target.value)}
            placeholder="Judul untuk mesin pencari..."
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Meta Description (SEO)</label>
          <input
            type="text"
            value={formState.metaDescription}
            onChange={(e) => onChange("metaDescription", e.target.value)}
            placeholder="Deskripsi untuk mesin pencari..."
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-500"
          />
        </div>
      </div>

      {/* Status Publikasi */}
      <div className="flex items-center gap-2 pt-2">
        <input
          type="checkbox"
          id="page-is-published"
          checked={formState.isPublished}
          onChange={(e) => onChange("isPublished", e.target.checked)}
          className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-900 border-slate-700"
        />
        <label htmlFor="page-is-published" className="text-xs font-medium text-slate-300 cursor-pointer">
          Terbitkan Halaman (Publik dapat mengakses langsung setelah disimpan)
        </label>
      </div>
    </div>
  );
};
