"use client";

import React from "react";
import Link from "next/link";
import { Edit2, Trash2, Eye, EyeOff, ExternalLink, FileText, Layers } from "lucide-react";
import { PAGE_TEMPLATES } from "@/lib/admin/dynamic-page-types";
import type { DynamicPageItem } from "@/lib/admin/dynamic-page-types";

interface DynamicPageRowProps {
  readonly page: DynamicPageItem;
  readonly onTogglePublish: (page: DynamicPageItem) => void;
  readonly onEdit: (page: DynamicPageItem) => void;
  readonly onDelete: (page: DynamicPageItem) => void;
}

export const DynamicPageRow: React.FC<DynamicPageRowProps> = ({
  page,
  onTogglePublish,
  onEdit,
  onDelete,
}) => {
  const templateMeta = PAGE_TEMPLATES.find((t) => t.id === page.template);

  return (
    <div className="p-4 rounded-xl bg-[#1E293B] border border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <div className="p-2.5 rounded-lg bg-slate-800 text-amber-400 shrink-0 mt-0.5 sm:mt-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-white text-sm truncate">{page.title}</h3>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1">
              <Layers className="w-3 h-3 text-amber-400" />
              <span>{templateMeta ? templateMeta.label : page.template}</span>
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                page.isPublished
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : "bg-slate-800 text-slate-400 border-slate-700"
              }`}
            >
              {page.isPublished ? "Terbit" : "Draf"}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-1">
            <Link
              href={`/${page.slug}`}
              target="_blank"
              className="text-xs font-mono text-slate-400 hover:text-amber-400 transition flex items-center gap-1 truncate"
            >
              <span>/{page.slug}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </Link>
            {page.category && (
              <>
                <span className="text-slate-600 text-xs">•</span>
                <span className="text-xs text-slate-400">{page.category}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={() => onTogglePublish(page)}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          title={page.isPublished ? "Jadikan Draf" : "Terbitkan Halaman"}
        >
          {page.isPublished ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => onEdit(page)}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          title="Ubah Halaman"
        >
          <Edit2 className="w-4 h-4 text-blue-400" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(page)}
          className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
          title="Hapus Halaman"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </button>
      </div>
    </div>
  );
};
