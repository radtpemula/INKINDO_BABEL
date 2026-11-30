"use client";

import React from "react";
import { Search } from "lucide-react";
import { PAGE_TEMPLATES } from "@/lib/admin/dynamic-page-types";
import type { PageTemplate } from "@/lib/admin/dynamic-page-types";

interface DynamicPageFilterBarProps {
  readonly search: string;
  readonly onSearchChange: (value: string) => void;
  readonly selectedStatus: "ALL" | "PUBLISHED" | "DRAFT";
  readonly onStatusChange: (status: "ALL" | "PUBLISHED" | "DRAFT") => void;
  readonly selectedTemplate: PageTemplate | "ALL";
  readonly onTemplateChange: (template: PageTemplate | "ALL") => void;
  readonly totalCount: number;
  readonly draftCount: number;
  readonly publishedCount: number;
  readonly getTemplateCount: (templateId: string) => number;
}

export const DynamicPageFilterBar: React.FC<DynamicPageFilterBarProps> = ({
  search,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  selectedTemplate,
  onTemplateChange,
  totalCount,
  draftCount,
  publishedCount,
  getTemplateCount,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari judul, slug, atau kategori..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#1E293B] border border-slate-700 text-sm text-white placeholder-slate-400 focus:outline-hidden focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-900/70 p-1 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => onStatusChange("ALL")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                selectedStatus === "ALL" ? "bg-amber-500 text-white font-semibold" : "text-slate-400 hover:text-white"
              }`}
            >
              Semua ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => onStatusChange("DRAFT")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                selectedStatus === "DRAFT" ? "bg-amber-500 text-white font-semibold" : "text-slate-400 hover:text-white"
              }`}
            >
              Draf ({draftCount})
            </button>
            <button
              type="button"
              onClick={() => onStatusChange("PUBLISHED")}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                selectedStatus === "PUBLISHED" ? "bg-amber-500 text-white font-semibold" : "text-slate-400 hover:text-white"
              }`}
            >
              Terbit ({publishedCount})
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onTemplateChange("ALL")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
            selectedTemplate === "ALL" ? "bg-amber-500 text-white font-semibold" : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          Semua Template ({totalCount})
        </button>
        {PAGE_TEMPLATES.map((tmpl) => {
          const count = getTemplateCount(tmpl.id);
          return (
            <button
              key={tmpl.id}
              type="button"
              onClick={() => onTemplateChange(tmpl.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedTemplate === tmpl.id ? "bg-amber-500 text-white font-semibold" : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {tmpl.label} ({count})
            </button>
          );
        })}
      </div>
    </div>
  );
};
